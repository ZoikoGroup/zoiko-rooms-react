"use client";

import { useState, useRef, useEffect } from "react";
import { Send, Square, AlertTriangle, Sparkles } from "lucide-react";
import { useChatContext } from "./ChatProvider";
import { AnswerCard } from "./AnswerCard";
import { ContactCard } from "./ContactCard";
import { SystemMessage } from "./SystemMessage";
import { AssistantAvatar } from "./AssistantAvatar";
import { AssistantHome } from "./AssistantHome";
import { VoiceButton } from "./VoiceButton";
import { MAX_MESSAGE_LENGTH } from "./voice-limits";
import { primeSpeech, speak, stopSpeaking, useReadAloud } from "./speech";

function TypingDots() {
  return (
    <span className="flex items-center gap-1 py-1">
      <span className="typing-dot-1 h-1.5 w-1.5 rounded-full bg-slate-400" />
      <span className="typing-dot-2 h-1.5 w-1.5 rounded-full bg-slate-400" />
      <span className="typing-dot-3 h-1.5 w-1.5 rounded-full bg-slate-400" />
    </span>
  );
}

export function ChatPanel({ voiceActive = true }: { voiceActive?: boolean }) {
  const { messages, isLoading, error, sendMessage, contact, stopGenerating, t, displayText, translating, translateFailed, language } = useChatContext();
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const readAloud = useReadAloud();
  /** A question asked by voice is answered aloud. */
  const dictated = useRef(false);
  const answerAloud = useRef(false);
  /** When the question now waiting for an answer was sent. */
  const askedAt = useRef<number | null>(null);

  // Read a newly arrived answer aloud: after a spoken question, or when "Read answers aloud" is on.
  useEffect(() => {
    const last = messages[messages.length - 1];
    if (askedAt.current === null || last?.role !== "assistant" || Date.parse(last.created_at) < askedAt.current) return;
    askedAt.current = null;
    const wanted = readAloud || answerAloud.current;
    answerAloud.current = false;
    if (wanted) speak(last.id, displayText(last), language);
  }, [messages, readAloud, displayText, language]);

  // The box grows with the message (up to its maximum), so spoken words stay in view.
  useEffect(() => {
    const box = inputRef.current;
    if (!box) return;
    box.style.height = "auto";
    if (input) box.style.height = `${box.scrollHeight}px`;
    box.scrollTop = box.scrollHeight;
  }, [input]);

  // Nothing keeps talking once the chat is closed.
  useEffect(() => () => stopSpeaking(), []);

  const ask = (text: string, source?: Parameters<typeof sendMessage>[1]) => {
    askedAt.current = Date.now();
    sendMessage(text, source);
  };

  // Quick questions are written in English: remember that, and show them in the chosen language.
  const askQuickQuestion = (question: string) => ask(question, { lang: "EN", display: t(question) });

  // The home screen stays until the visitor sends their first message (a
  // cleared chat only holds the system welcome, so it shows the home again).
  const showHome = !isLoading && !messages.some((m) => m.role === "user");

  useEffect(() => {
    // Scroll the message list itself (not the page behind it), without a smooth
    // animation that would fight the reply reveal's own scroll-following.
    const list = messagesEndRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, isLoading]);

  const handleSend = (text = input, byVoice = dictated.current) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;
    answerAloud.current = byVoice;
    dictated.current = false;
    if (answerAloud.current) {
      stopSpeaking();
      primeSpeech();
    }
    ask(trimmed);
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div ref={messagesEndRef} className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4">
        {showHome ? (
          <AssistantHome onAsk={askQuickQuestion} disabled={isLoading} t={t} />
        ) : (
          messages.map((msg) =>
            msg.role === "user" ? (
              <div key={msg.id} className="animate-chat-msg-right flex justify-end">
                <div
                  className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm leading-relaxed text-white"
                  style={{ backgroundColor: "var(--color-user-bubble-bg)", color: "var(--color-user-bubble-text)" }}
                >
                  {displayText(msg)}
                </div>
              </div>
            ) : msg.role === "system" ? (
              <SystemMessage key={msg.id} content={msg.content} />
            ) : (
              <AnswerCard key={msg.id} message={{ ...msg, content: displayText(msg) }} onSuggestionClick={askQuickQuestion} />
          )
          )
        )}

        {(translating || translateFailed) && !showHome && (
          <p
            role="status"
            className="rounded-full px-3 py-1.5 text-center text-[11px]"
            style={{ backgroundColor: "var(--color-welcome-bg)", color: "var(--color-welcome-text)" }}
          >
            {translateFailed
              ? t("Couldn't translate earlier messages; they are shown in their original language.")
              : t("Translating earlier messages…")}
          </p>
        )}

        {(isLoading) && (
          <div className="animate-chat-msg-left flex flex-col gap-2">
            <div className="flex items-start gap-2.5">
              <AssistantAvatar />
              <div
                className="max-w-[85%] rounded-2xl rounded-tl-sm bg-white px-4 py-2.5 text-sm leading-relaxed ring-1"
                style={{
                  backgroundColor: "var(--color-assistant-bubble-bg)",
                  color: "var(--color-assistant-bubble-text)",
                  borderColor: "var(--color-assistant-bubble-border)",
                }}
              >
                <TypingDots />
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="animate-chat-msg-left flex items-start gap-2 rounded-2xl px-4 py-3 text-sm" style={{ backgroundColor: "var(--color-error-bg)", color: "var(--color-error-text)" }}>
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="flex-1">{error}</span>
          </div>
        )}

        {contact && <ContactCard contact={contact} />}
      </div>

      <footer className="border-t p-4" style={{ borderColor: "var(--color-header-border)" }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="relative flex items-end gap-1.5 rounded-[1.75rem] border py-1.5 pl-2 pr-1.5 transition-shadow focus-within:shadow-[0_0_0_1px_var(--color-focus-ring)]"
          style={{ borderColor: "var(--color-home-question-border)", backgroundColor: "var(--color-composer-bg)" }}
        >
          <span
            aria-hidden="true"
            className="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
            style={{ backgroundColor: "var(--color-home-red-bg)", color: "var(--color-brand-red)" }}
          >
            <Sparkles className="h-[18px] w-[18px]" />
          </span>
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t("Ask me anything about rooms, listings, payments, or rules…")}
            maxLength={MAX_MESSAGE_LENGTH}
            aria-label="Message Ask Zoiko"
            rows={1}
            disabled={isLoading}
            className="max-h-32 min-w-0 flex-1 resize-none bg-transparent px-1 py-2.5 text-sm outline-none placeholder:overflow-hidden placeholder:text-ellipsis placeholder:whitespace-nowrap disabled:opacity-60"
            style={{ color: "var(--color-assistant-bubble-text)" }}
          />
          <VoiceButton
            active={voiceActive}
            disabled={isLoading}
            draft={input}
            language={language}
            t={t}
            onSpoken={(text) => handleSend(text, true)}
            onDraft={(text) => {
              dictated.current = true;
              setInput(text);
            }}
          />
          {isLoading ? (
            <button
              type="button"
              aria-label="Stop generating"
              title="Stop generating"
              onClick={stopGenerating}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-300 text-slate-700 transition-colors hover:bg-slate-400 dark:bg-white/20 dark:text-slate-100"
            >
              <Square className="h-4 w-4 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Send message"
              className="flex h-11 w-14 shrink-0 items-center justify-center rounded-full bg-brand-red text-white transition-colors hover:bg-brand-red-dark disabled:opacity-50"
            >
              <Send className="h-5 w-5" />
            </button>
          )}
        </form>
        <p className="mt-2.5 text-center text-[10px] leading-relaxed" style={{ color: "var(--color-gray-400)" }}>
          {t("Provides information and helps you use Zoiko Rooms. It does not make platform decisions.")}
          <br />
          {t("Voice input may be processed by your browser’s speech service or ours; we don’t keep audio.")}
          <br />
          Zoiko Rooms is a trading name of Zoiko Realty Group.
        </p>
      </footer>
    </div>
  );
}