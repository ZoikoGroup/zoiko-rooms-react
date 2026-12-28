"use client";

import { createContext, useContext, useState, useCallback, useEffect, useRef, type ReactNode } from "react";
import { WELCOME_MESSAGE } from "./welcome";
import { translations, type LanguageCode } from "@/lib/i18n/translations";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  answer_type?: string;
  citations?: Array<{
    citation_id: string;
    source_type: string;
    source_id: string;
    title?: string;
    section?: string;
    url?: string;
  }>;
  suggestions?: string[];
  deep_links?: Array<{ label: string; path: string }>;
  handoff?: { id: string; message: string };
  created_at: string;
  /** Language the text was written in (the assistant's language at the time). */
  lang?: LanguageCode;
  /** Translations of `content`, filled in when the language is switched. */
  translations?: Partial<Record<LanguageCode, string>>;
}

export interface ArchivedSession {
  id: string;
  title: string;
  createdAt: string;
  messages: ChatMessage[];
}

export type ContactStatus = "draft" | "sending" | "sent" | "error";

export interface ContactDraft {
  recipient: string;
  subject: string;
  body: string;
  /** Render the in-chat ActionCard only while this is not "sent". */
  status: ContactStatus;
  error?: string;
}

export interface ChatState {
  isOpen: boolean;
  messages: ChatMessage[];
  isLoading: boolean;
  error: string | null;
  sessionId: string | null;
  theme: "light" | "dark" | "system";
  resolvedTheme: "light" | "dark";
  history: ArchivedSession[];
  contact: ContactDraft | null;
}

interface ChatContextValue extends ChatState {
  toggleChat: () => void;
  openChat: () => void;
  closeChat: () => void;
  /** `source` is for text that is not in the assistant's current language (quick questions are English). */
  sendMessage: (content: string, source?: { lang: LanguageCode; display?: string }) => Promise<void>;
  clearMessages: () => void;
  stopGenerating: () => void;
  newConversation: () => void;
  clearChat: () => void;
  deleteHistory: (sessionId: string) => void;
  setTheme: (theme: "light" | "dark" | "system") => void;
  openHistory: (sessionId: string) => void;
  openContact: () => void;
  cancelContact: () => void;
  language: LanguageCode;
  /** True while earlier messages are being translated after a language switch. */
  translating: boolean;
  translateFailed: boolean;
  /** Text of a message in the assistant's current language (the original until translated). */
  displayText: (message: ChatMessage) => string;
  setLanguage: (code: LanguageCode) => void;
  /** Translate a chat UI string into the assistant's language. */
  t: (text: string) => string;
  confirmContact: (payload: { recipient: string; subject: string; body: string }) => Promise<void>;
}

const ChatContext = createContext<ChatContextValue | null>(null);

/** Ids of assistant replies that just arrived, so only they get the reveal animation. */
export const freshMessageIds = new Set<string>();

export function useChatContext() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChatContext must be used within ChatProvider");
  return ctx;
}

let _sessionId: string | null = null;

const SESSION_KEY = "zoiko-assistant-session-id";

/**
 * Base URL of the Zoiko Rooms public assistant API.
 *
 * Defaults to an empty string, which resolves the request to the same-origin
 * route handler `app/api/public/assistant/messages` — no CORS, no extra host,
 * works identically on any dev/prod origin.
 *
 * Set NEXT_PUBLIC_ASSISTANT_API_URL only when pointing at a separate hosted
 * backend whose CORS allowlist includes this site (e.g. https://app.zoikorooms.com).
 */
const PUBLIC_AI_API_URL = (process.env.NEXT_PUBLIC_ASSISTANT_API_URL ?? "").replace(/\/+$/, "");
const ASSISTANT_MESSAGES_PATH = "/api/public/assistant/messages";

/** Resolve the REST path prefix to its NEXT_PUBLIC_* source, inlined at build time. */
const PUBLIC_AI_API_URL_SOURCE = process.env.NEXT_PUBLIC_ASSISTANT_API_URL ?? "";

class ChatRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ChatRequestError";
  }
}

function normalizeSourceType(raw: unknown): string {
  if (typeof raw !== "string") return "source";
  const v = raw.toUpperCase();
  if (v === "KNOWLEDGE" || v === "KNOWLEDGE_BASE") return "knowledge_base";
  if (v === "AUTHORITATIVE_API") return "authoritative_api";
  return "source";
}

/**
 * Translate a fetch failure into a human-readable, actionable message.
 * The browser only surfaces network/CORS failures as `TypeError: Failed to fetch`,
 * so we surface the actual resolved URL and rebuild the reason from context.
 */
function chatErrorText(err: unknown, signal: AbortSignal, url: string): string {
  if (err instanceof ChatRequestError) return err.message;

  if (err && typeof err === "object" && (err as { name?: string }).name === "AbortError") {
    if (signal.reason && (signal.reason as { message?: string })?.message === "timeout") {
      return "The assistant took too long to respond. Please try again.";
    }
    return "Request cancelled.";
  }

  if (err instanceof TypeError || (err && typeof err === "object" && (err as { name?: string }).name === "TypeError")) {
    return `Couldn't reach the assistant API at ${url}. The backend may be offline or blocking the request (CORS). Verify the service is running and that CORS allows this origin, then try again.`;
  }

  return err instanceof Error ? err.message : "An unexpected error occurred.";
}

function createSessionId(): string {
  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  try {
    localStorage.setItem(SESSION_KEY, id);
  } catch {
    // ignore storage failures
  }
  return id;
}

function getOrCreateSessionId(): string {
  if (_sessionId) return _sessionId;
  if (typeof window !== "undefined") {
    const stored = localStorage.getItem(SESSION_KEY);
    if (stored) {
      _sessionId = stored;
      return stored;
    }
  }
  _sessionId = createSessionId();
  return _sessionId;
}

function freshSessionId(): string {
  _sessionId = createSessionId();
  return _sessionId;
}

function getInitialTheme(): "light" | "dark" | "system" {
  if (typeof window !== "undefined") {
    const stored = localStorage.getItem("zoiko-assistant-theme") as "light" | "dark" | "system" | null;
    if (stored) return stored;
  }
  return "system";
}

function resolveTheme(theme: "light" | "dark" | "system"): "light" | "dark" {
  if (theme === "system") {
    if (typeof window !== "undefined") {
      return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    return "light";
  }
  return theme;
}

const HISTORY_KEY = "zoiko-assistant-history";

function loadHistory(): ArchivedSession[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ArchivedSession[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function titleFromMessages(messages: ChatMessage[]): string {
  const firstUser = messages.find((m) => m.role === "user");
  if (!firstUser) return "New chat";
  const clean = firstUser.content.replace(/\s+/g, " ").trim();
  return clean.length > 48 ? `${clean.slice(0, 48).trimEnd()}…` : clean;
}

const CHAT_LANGUAGE_KEY = "zoiko-chat-language";
const CHAT_LANGUAGES = ["EN", "DE", "FR", "ES", "PT"] as const;
const TRANSLATE_ENDPOINT = "/api/public/assistant/translate";

export function ChatProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>("EN");
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [theme, setThemeState] = useState<"light" | "dark" | "system">(() => getInitialTheme());
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">(() => resolveTheme(getInitialTheme()));
  const [history, setHistory] = useState<ArchivedSession[]>(() => loadHistory());
  const [contact, setContact] = useState<ContactDraft | null>(null);
  const messagesRef = useRef<ChatMessage[]>([]);
  const activeSessionRef = useRef<string | null>(null);
  const mountedRef = useRef(false);
  const generationRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const [translating, setTranslating] = useState(false);
  const [translateFailed, setTranslateFailed] = useState(false);
  const inflightRef = useRef(new Set<string>());
  const failedRef = useRef(new Set<string>());

  useEffect(() => {
    mountedRef.current = true;
  }, []);

  // The assistant keeps its own language, independent of the website's. Until the
  // user picks one here it starts from the site language.
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(CHAT_LANGUAGE_KEY) ?? window.localStorage.getItem("zoiko-language");
      if (stored && (CHAT_LANGUAGES as readonly string[]).includes(stored)) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from localStorage on mount
        setLanguageState(stored as LanguageCode);
      }
    } catch {
      // ignore
    }
  }, []);

  const t = useCallback(
    (text: string) => (language === "EN" ? text : translations[language]?.[text] ?? text),
    [language],
  );

  // Log the resolved assistant API endpoint once at mount so misconfiguration
  // (undefined / wrong host / wrong port) is visible in the browser console.
  useEffect(() => {
    const endpoint = `${PUBLIC_AI_API_URL || "(same-origin)"}${ASSISTANT_MESSAGES_PATH}`;
    console.info(`[assistant] NEXT_PUBLIC_ASSISTANT_API_URL=${PUBLIC_AI_API_URL_SOURCE === "" ? "(unset — using same-origin route)" : PUBLIC_AI_API_URL_SOURCE} → endpoint=${endpoint}`);
  }, []);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    if (!mountedRef.current) return;
    const resolved = resolveTheme(theme);
    setResolvedTheme(resolved);
    localStorage.setItem("zoiko-assistant-theme", theme);
  }, [theme]);

  useEffect(() => {
    if (!mountedRef.current || theme !== "system") return;
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => setResolvedTheme(resolveTheme("system"));
    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }, [theme]);

  // Single commit path for every message-list change. It updates `messagesRef`
  // synchronously before scheduling state, so callers that read the ref in the
  // same tick (finalizeCurrent on New chat) always see the latest messages —
  // otherwise a reply committed in the same tick as "New chat" could be missed
  // by the archive and the whole session lost.
  const commitMessages = useCallback((updater: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[])) => {
    const prev = messagesRef.current;
    const next = typeof updater === "function" ? (updater as (prev: ChatMessage[]) => ChatMessage[])(prev) : updater;
    messagesRef.current = next;
    setMessages(next);
  }, []);

  const setLanguage = useCallback((code: LanguageCode) => {
    setLanguageState(code);
    try {
      window.localStorage.setItem(CHAT_LANGUAGE_KEY, code);
    } catch {
      // ignore
    }
  }, []);

  /** Text of a message in the current language (the original until translated). */
  const displayText = useCallback(
    (message: ChatMessage) => (message.lang === language ? message.content : message.translations?.[language] ?? message.content),
    [language],
  );

  // After a language switch, translate every earlier message that is not yet available in
  // the new language, so the whole thread follows the chosen language.
  useEffect(() => {
    const pending = messages.filter((m) => {
      if (m.role === "system" || !m.content.trim() || m.lang === language || m.translations?.[language]) return false;
      const key = `${m.id}:${language}`;
      return !inflightRef.current.has(key) && !failedRef.current.has(key);
    });
    if (pending.length === 0) return;
    pending.forEach((m) => inflightRef.current.add(`${m.id}:${language}`));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- status flags for the translation request started below
    setTranslating(true);
    setTranslateFailed(false);
    let alive = true;
    const target = language;
    (async () => {
      for (let i = 0; i < pending.length; i += 40) {
        const batch = pending.slice(i, i + 40);
        try {
          const res = await fetch(TRANSLATE_ENDPOINT, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ texts: batch.map((m) => m.content), language: target, sessionId: _sessionId ?? undefined }),
          });
          const data = await res.json();
          if (!res.ok || !data.ok || !Array.isArray(data.texts) || data.texts.length !== batch.length) {
            throw new Error("translate failed");
          }
          const byId = new Map(batch.map((m, index) => [m.id, String(data.texts[index])]));
          commitMessages((prev) =>
            prev.map((m) => (byId.has(m.id) ? { ...m, translations: { ...m.translations, [target]: byId.get(m.id)! } } : m)),
          );
        } catch {
          batch.forEach((m) => failedRef.current.add(`${m.id}:${target}`));
          setTranslateFailed(true);
        } finally {
          batch.forEach((m) => inflightRef.current.delete(`${m.id}:${target}`));
        }
      }
      // Clear whenever nothing is left in flight, even if a newer run of this effect took over.
      if (inflightRef.current.size === 0) setTranslating(false);
    })();
    return () => {
      alive = false;
    };
  }, [messages, language, commitMessages]);

  const finalizeCurrent = useCallback(() => {
    const currentId = activeSessionRef.current || _sessionId;
    const msgs = messagesRef.current;
    // Only archive chats the user actually took part in (not a bare welcome message).
    if (!currentId || !msgs.some((m) => m.role === "user")) return;
    setHistory((prev) => {
      const exists = prev.some((s) => s.id === currentId);
      const entry: ArchivedSession = {
        id: currentId,
        title: titleFromMessages(msgs),
        createdAt: prev.find((s) => s.id === currentId)?.createdAt || new Date().toISOString(),
        messages: msgs,
      };
      const next: ArchivedSession[] =
        exists ? prev.map((s) => (s.id === currentId ? entry : s)) : [entry, ...prev];
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const toggleChat = useCallback(() => setIsOpen((prev) => !prev), []);
  const openChat = useCallback(() => setIsOpen(true), []);
  const closeChat = useCallback(() => setIsOpen(false), []);

  const clearMessages = useCallback(() => {
    generationRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setIsLoading(false);
    const confirmationMessage: ChatMessage = {
      id: `sys_${Date.now()}`,
      role: "system",
      content: "Chat cleared. What can I help you with?",
      created_at: new Date().toISOString(),
    };
    commitMessages([confirmationMessage]);
  }, [commitMessages]);

  const newConversation = useCallback(() => {
    // finalizeCurrent skips chats with no user message, so an empty chat is never archived.
    finalizeCurrent();
    generationRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setIsLoading(false);
    activeSessionRef.current = freshSessionId();
    const welcomeMessage: ChatMessage = {
      id: `sys_${Date.now()}`,
      role: "system",
      content: WELCOME_MESSAGE,
      created_at: new Date().toISOString(),
    };
    commitMessages([welcomeMessage]);
    setError(null);
  }, [finalizeCurrent, commitMessages]);

  const clearChat = useCallback(() => {
    generationRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setIsLoading(false);
    const welcomeMessage: ChatMessage = {
      id: `sys_${Date.now()}`,
      role: "system",
      content: WELCOME_MESSAGE,
      created_at: new Date().toISOString(),
    };
    commitMessages([welcomeMessage]);
    setError(null);
    const currentId = activeSessionRef.current || _sessionId;
    if (currentId) {
      setHistory((prev) => {
        const next = prev.filter((s) => s.id !== currentId);
        try {
          localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
        } catch {
          // ignore storage failures
        }
        return next;
      });
    }
  }, [commitMessages]);

  const deleteHistory = useCallback((sessionId: string) => {
    setHistory((prev) => {
      const next = prev.filter((s) => s.id !== sessionId);
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        // ignore storage failures
      }
      return next;
    });

    if (activeSessionRef.current === sessionId || _sessionId === sessionId) {
      generationRef.current += 1;
      abortRef.current?.abort();
      abortRef.current = null;
      setIsLoading(false);
      setError(null);
      activeSessionRef.current = freshSessionId();
      const welcomeMessage: ChatMessage = {
        id: `sys_${Date.now()}`,
        role: "system",
        content: WELCOME_MESSAGE,
        created_at: new Date().toISOString(),
      };
      commitMessages([welcomeMessage]);
    }
  }, [commitMessages]);

  const openHistory = useCallback(
    (sessionId: string) => {
      const session = loadHistory().find((s) => s.id === sessionId);
      if (!session) return;
      generationRef.current += 1;
      abortRef.current?.abort();
      abortRef.current = null;
      setIsLoading(false);
      commitMessages(session.messages);
      activeSessionRef.current = sessionId;
      _sessionId = sessionId;
      setError(null);
    },
    [commitMessages]
  );

  const stopGenerating = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const setTheme = useCallback((newTheme: "light" | "dark" | "system") => {
    setThemeState(newTheme);
  }, []);

  const openContact = useCallback(() => {
    commitMessages((prev) => [
      ...prev,
      {
        id: `usr_${Date.now()}`,
        role: "user",
        content: "✉️ I'd like to email the Zoiko Rooms support team.",
        created_at: new Date().toISOString(),
      },
    ]);
    setContact({
      recipient: "admin@zoikorooms.com",
      subject: "Zoiko Rooms support request",
      body: "",
      status: "draft",
    });
    setError(null);
  }, [commitMessages]);

  const cancelContact = useCallback(() => {
    setContact((prev) => {
      if (prev && prev.status === "sending") return prev;
      return null;
    });
    commitMessages((prev) => [
      ...prev,
      {
        id: `sys_${Date.now()}`,
        role: "system",
        content: "Email request cancelled. Let me know if you need anything else.",
        created_at: new Date().toISOString(),
      },
    ]);
    setError(null);
  }, [commitMessages]);

  const confirmContact = useCallback(
    async (payload: { recipient: string; subject: string; body: string }) => {
      setContact((prev) => (prev ? { ...prev, status: "sending", error: undefined } : prev));
      setError(null);
      try {
        const res = await fetch("/api/assistant/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!data.ok) {
          throw new Error(data.error?.detail || "Failed to send email");
        }
        commitMessages((prev) => [
          ...prev,
          {
            id: `asst_${Date.now()}`,
            role: "assistant",
            content: `Your message has been sent to **${payload.recipient}**.\n\n**Subject:** ${payload.subject}\n\nWe'll get back to you by email shortly. Reference: ${data.data.message_id}.`,
            created_at: new Date().toISOString(),
          },
        ]);
        setContact(null);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Something went wrong sending your email.";
        setContact((prev) => (prev ? { ...prev, status: "error", error: message } : prev));
      }
    },
    [commitMessages]
  );

  const sendMessage = useCallback(async (content: string, source?: { lang: LanguageCode; display?: string }) => {
    const userMessage: ChatMessage = {
      id: `usr_${Date.now()}`,
      role: "user",
      content,
      lang: source?.lang ?? language,
      translations: source?.display && source.display !== content ? { [language]: source.display } : undefined,
      created_at: new Date().toISOString(),
    };

    // Untrusted, client-held conversation context. The server re-caps this too;
    // we keep ~3 exchanges (6 turns) of non-system history to bound payload size.
    // Taken before the new message is committed: the server expects history to
    // end with the assistant's last reply, and gets `content` separately.
    const history = messagesRef.current
      .filter((m) => m.role !== "system")
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));

    commitMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);
    setError(null);

    const requestGeneration = generationRef.current;
    const controller = new AbortController();
    abortRef.current?.abort();
    abortRef.current = controller;
    const url = `${PUBLIC_AI_API_URL || ""}${ASSISTANT_MESSAGES_PATH}`;
    const timeoutMs = 90000;
    const timeoutId = setTimeout(
      () => controller.abort(new Error("timeout")),
      timeoutMs
    );

    try {
      const sessionId = getOrCreateSessionId();
      activeSessionRef.current = sessionId;

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: content, history, sessionId, language }),
        signal: controller.signal,
        cache: "no-store",
      });

      if (res.status === 429) {
        throw new Error(
          "You've sent a lot of messages recently — please wait a minute and try again."
        );
      }
      if (!res.ok) {
        throw new Error(
          "The assistant is temporarily unavailable. Please try again shortly."
        );
      }

      const data = await res.json();

      if (data.sessionId) {
        _sessionId = data.sessionId;
        try {
          localStorage.setItem(SESSION_KEY, data.sessionId);
        } catch {
          // ignore
        }
      }

      if (generationRef.current !== requestGeneration) return;

      if (typeof data.answer !== "string" || !data.answer.trim()) {
        const message = "The assistant didn't return an answer. Please try again.";
        throw new ChatRequestError(language === "EN" ? message : translations[language]?.[message] ?? message);
      }

      const assistantId = `asst_${Date.now()}`;
      freshMessageIds.add(assistantId);
      const assistantMessage: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content: typeof data.answer === "string" ? data.answer : "",
        answer_type: typeof data.answerType === "string" ? data.answerType : "GUIDANCE",
        citations: Array.isArray(data.citations)
          ? data.citations.map((c: Record<string, unknown>) => ({
              citation_id: String(c.citationId ?? ""),
              source_type: normalizeSourceType(c.sourceType ?? ""),
              source_id: String(c.sourceId ?? ""),
              section: c.section ? String(c.section) : undefined,
              title: c.title ? String(c.title) : undefined,
              url: c.url ? String(c.url) : undefined,
            }))
          : [],
        suggestions: Array.isArray(data.suggestions)
          ? data.suggestions.map((s: unknown) => String(s)).filter(Boolean)
          : [],
        deep_links: Array.isArray(data.deepLinks)
          ? data.deepLinks
              .map((d: Record<string, unknown>) =>
                typeof d.label === "string" && typeof d.path === "string" ? { label: d.label, path: d.path } : null
              )
              .filter((d: { label: string; path: string } | null): d is { label: string; path: string } => d !== null)
          : [],
        handoff:
          data.handoff && typeof data.handoff === "object"
            ? {
                id: String((data.handoff as { id?: unknown }).id ?? "HD-UNKNOWN"),
                message: String((data.handoff as { message?: unknown }).message ?? ""),
              }
            : undefined,
        lang: language,
        created_at: new Date().toISOString(),
      };

      commitMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      if (generationRef.current !== requestGeneration) return;
      setError(chatErrorText(err, controller.signal, url));
    } finally {
      clearTimeout(timeoutId);
      if (abortRef.current === controller) abortRef.current = null;
      setIsLoading(false);
    }
  }, [commitMessages, language]);

  return (
    <ChatContext.Provider
      value={{
        isOpen,
        messages,
        isLoading,
        error,
        sessionId: _sessionId,
        theme,
        resolvedTheme,
        history,
        contact,
        language,
        translating,
        translateFailed,
        displayText,
        setLanguage,
        t,
        toggleChat,
        openChat,
        closeChat,
        sendMessage,
        clearMessages,
        stopGenerating,
        newConversation,
        clearChat,
        deleteHistory,
        openHistory,
        setTheme,
        openContact,
        cancelContact,
        confirmContact,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}
