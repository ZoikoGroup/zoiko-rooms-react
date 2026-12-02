// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { LanguageProvider } from "../lib/i18n/LanguageProvider";
import { ChatProvider, useChatContext } from "../components/assistant/ChatProvider";
import { ChatPanel } from "../components/assistant/ChatPanel";
import { translations } from "../lib/i18n/translations";
import { handleTurn, type TurnRequest } from "../assistant/orchestration/turn-handler";
import type { ModelGateway } from "../assistant/intelligence/model-gateway";
import { seedChunks, clearChunks } from "../assistant/knowledge/chunk-store";
import { allSeedChunks } from "../assistant/knowledge/seed";

const LANGS = ["DE", "FR", "ES", "PT"] as const;

/* ---------- BUG-016: every quick question has a translation ---------- */

function quotedStrings(source: string): string[] {
  return [...source.matchAll(/"((?:[^"\\]|\\.)+)"/g)].map((m) => m[1].replace(/\\"/g, '"'));
}

describe("BUG-016: quick questions are translated in every language", () => {
  const composer = readFileSync("assistant/orchestration/response-composer.ts", "utf8");
  const home = readFileSync("components/assistant/home-content.ts", "utf8");

  // Suggestion strings the server can send (guidance follow-ups + per-intent ones).
  const guidance = quotedStrings(
    composer.slice(composer.indexOf("GUIDANCE_FOLLOW_UPS"), composer.indexOf("const normaliseQuestion"))
  ).filter((s) => !s.includes("\\b") && s.length > 6 && /^[A-Z]/.test(s));
  const intent = quotedStrings(
    composer.slice(composer.indexOf("const suggestions: Record"), composer.indexOf("function generateDeepLinks"))
  ).filter((s) => /^[A-Z][a-z]/.test(s) && s.includes(" "));
  const popular = [...home.slice(home.indexOf("export const POPULAR_QUESTIONS")).matchAll(/question: "([^"]+)"/g)].map((m) => m[1]);

  it("found the strings to check", () => {
    expect(guidance.length).toBeGreaterThan(15);
    expect(intent.length).toBeGreaterThanOrEqual(14);
    expect(popular).toHaveLength(10);
  });

  for (const lang of LANGS) {
    it(`${lang}: all server suggestions and home popular questions are translated`, () => {
      const missing = [...new Set([...guidance, ...intent, ...popular])].filter(
        (q) => !translations[lang][q] || translations[lang][q] === q
      );
      expect(missing).toEqual([]);
    });
  }

  it("no empty translations", () => {
    for (const lang of LANGS) {
      for (const [k, v] of Object.entries(translations[lang])) expect(v.trim().length, `${lang}:${k}`).toBeGreaterThan(0);
    }
  });
});

/* ---------- BUG-016: greeting follows the chosen language ---------- */

const gateway: ModelGateway = {
  async generate() {
    throw new Error("greeting must not call the model");
  },
  async generateStream() {
    throw new Error("unused");
  },
};
const base: TurnRequest = {
  conversation_id: "c1",
  session_id: "s1",
  user_message: "",
  principal_role: "anonymous",
  market_code: "GB",
};

describe("BUG-016: greeting reply is in the selected language", () => {
  beforeEach(() => {
    clearChunks();
    seedChunks(allSeedChunks);
  });
  const cases: Array<[string, string, RegExp]> = [
    ["en-GB", "Hi", /^Hello!/],
    ["fr-FR", "Hi", /^Bonjour/],
    ["fr-FR", "hello", /^Bonjour/],
    ["fr-FR", "Hey!", /^Bonjour/],
    ["de-DE", "hi", /^Hallo/],
    ["es-ES", "hi there", /^¡Hola/],
    ["pt-PT", "hello there", /^Olá/],
    ["xx-XX", "hi", /^Hello!/],
  ];
  for (const [locale, text, re] of cases) {
    it(`"${text}" in ${locale}`, async () => {
      const r = await handleTurn({ ...base, user_message: text, locale }, gateway);
      expect(r.response_components.content).toMatch(re);
    });
  }
  it("no locale falls back to English", async () => {
    const r = await handleTurn({ ...base, user_message: "hi" }, gateway);
    expect(r.response_components.content).toMatch(/^Hello!/);
  });
});

/* ---------- BUG-015 + BUG-012 (floating widget) ---------- */

function Probe() {
  const { messages, history, newConversation, language, setLanguage, sendMessage, translating, translateFailed } = useChatContext();
  return (
    <div>
      <span data-testid="count">{messages.length}</span>
      <span data-testid="history">{history.length}</span>
      <span data-testid="lang">{language}</span>
      <span data-testid="translating">{String(translating)}</span>
      <span data-testid="failed">{String(translateFailed)}</span>
      <button onClick={() => newConversation()}>new</button>
      <button onClick={() => sendMessage("How do payments work?")}>send</button>
      {(["EN", "DE", "FR", "ES", "PT"] as const).map((c) => (
        <button key={c} onClick={() => setLanguage(c)}>
          lang-{c}
        </button>
      ))}
    </div>
  );
}

function mount() {
  render(
    <LanguageProvider>
      <ChatProvider>
        <Probe />
        <ChatPanel />
      </ChatProvider>
    </LanguageProvider>
  );
}

const text = (id: string) => screen.getByTestId(id).textContent;

type FetchCall = [string, { body: string }];
const fetchMock = vi.fn();
const messageCalls = () => (fetchMock.mock.calls as FetchCall[]).filter((c) => c[0].includes("/messages"));
const translateCalls = () => (fetchMock.mock.calls as FetchCall[]).filter((c) => c[0].includes("/translate"));

function installFetch(translate: (texts: string[], lang: string) => string[] | Error = (t, l) => t.map((x) => `[${l}] ${x.replace(/^\[[A-Z]{2}\] /, "")}`)) {
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (url: string, init: { body: string }) => {
    if (url.includes("/translate")) {
      const { texts, language } = JSON.parse(init.body);
      const out = translate(texts, language);
      if (out instanceof Error) return { ok: false, status: 502, json: async () => ({ ok: false }) };
      return { ok: true, status: 200, json: async () => ({ ok: true, texts: out }) };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({ answer: "Fake answer.", citations: [], suggestions: ["How do I list a room?"] }),
    };
  });
}

describe("widget: language switch + new chat", () => {
  beforeEach(() => {
    localStorage.clear();
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (query: string) => ({ matches: query.includes("reduced-motion"), media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false, onchange: null }),
    });
    Element.prototype.scrollIntoView = vi.fn();
    Element.prototype.scrollTo = vi.fn() as never;
    installFetch();
    vi.stubGlobal("fetch", fetchMock);
  });

  async function ask() {
    const before = messageCalls().length;
    fireEvent.click(screen.getByText("send"));
    await waitFor(() => expect(messageCalls().length).toBe(before + 1));
    await waitFor(() => expect(screen.getAllByText(/Fake answer\./).length).toBeGreaterThan(0));
    await act(async () => {});
  }

  it("BUG-015: previous messages are translated when the language changes", async () => {
    mount();
    await ask();
    fireEvent.click(screen.getByText("lang-FR"));
    expect(await screen.findByText("[FR] Fake answer.")).toBeTruthy();
    expect(screen.getByText("[FR] How do payments work?")).toBeTruthy();
    expect(screen.queryByText("Fake answer.")).toBeNull();
    expect(translateCalls()).toHaveLength(1);
    expect(JSON.parse(translateCalls()[0][1].body)).toMatchObject({ language: "FR", texts: ["How do payments work?", "Fake answer."] });
  });

  for (const code of ["DE", "ES", "PT"] as const) {
    it(`BUG-015: previous messages are translated to ${code}`, async () => {
      mount();
      await ask();
      fireEvent.click(screen.getByText(`lang-${code}`));
      expect(await screen.findByText(`[${code}] Fake answer.`)).toBeTruthy();
      expect(screen.getByText(`[${code}] How do payments work?`)).toBeTruthy();
    });
  }

  it("BUG-015: switching back shows the original text with no new translation call", async () => {
    mount();
    await ask();
    fireEvent.click(screen.getByText("lang-FR"));
    await screen.findByText("[FR] Fake answer.");
    fireEvent.click(screen.getByText("lang-EN"));
    expect(await screen.findByText("Fake answer.")).toBeTruthy();
    expect(screen.getByText("How do payments work?")).toBeTruthy();
    fireEvent.click(screen.getByText("lang-FR"));
    expect(await screen.findByText("[FR] Fake answer.")).toBeTruthy();
    expect(translateCalls()).toHaveLength(1);
  });

  it("BUG-015: DE -> FR -> ES translates the whole thread each time", async () => {
    mount();
    await ask();
    for (const code of ["DE", "FR", "ES"] as const) {
      fireEvent.click(screen.getByText(`lang-${code}`));
      expect(await screen.findByText(`[${code}] Fake answer.`)).toBeTruthy();
      expect(screen.getByText(`[${code}] How do payments work?`)).toBeTruthy();
    }
  });

  it("BUG-015: no translation request for an empty chat or when re-selecting the same language", async () => {
    mount();
    fireEvent.click(screen.getByText("lang-FR"));
    await act(async () => {});
    expect(translateCalls()).toHaveLength(0);
    await ask();
    fireEvent.click(screen.getByText("lang-FR"));
    await act(async () => {});
    expect(translateCalls()).toHaveLength(0);
  });

  it("BUG-015: messages sent in the new language are not re-translated; returning to EN translates them", async () => {
    mount();
    await ask();
    fireEvent.click(screen.getByText("lang-FR"));
    await screen.findByText("[FR] Fake answer.");
    await ask();
    expect(translateCalls()).toHaveLength(1);
    const bodies = messageCalls().map((c) => JSON.parse(c[1].body));
    expect(bodies[0].language).toBe("EN");
    expect(bodies[1].language).toBe("FR");
    expect(bodies[1].history.every((h: { role: string }) => h.role !== "system")).toBe(true);
    fireEvent.click(screen.getByText("lang-EN"));
    await waitFor(() => expect(translateCalls()).toHaveLength(2));
    expect(JSON.parse(translateCalls()[1][1].body).language).toBe("EN");
  });

  it("BUG-015: a quick question clicked in German shows in German (not English) in the thread", async () => {
    mount();
    fireEvent.click(screen.getByText("lang-DE"));
    fireEvent.click(screen.getByText("Wie funktioniert die Verifizierung?"));
    await waitFor(() => expect(messageCalls()).toHaveLength(1));
    expect(JSON.parse(messageCalls()[0][1].body)).toMatchObject({ message: "How does verification work?", language: "DE" });
    expect(await screen.findByText("Wie funktioniert die Verifizierung?")).toBeTruthy();
    expect(screen.queryByText("How does verification work?")).toBeNull();
    expect(translateCalls()).toHaveLength(0);
    // back to English shows the English question
    fireEvent.click(screen.getByText("lang-EN"));
    expect(await screen.findByText("How does verification work?")).toBeTruthy();
  });

  it("BUG-015: the translating notice never gets stuck when a message arrives mid-translation", async () => {
    mount();
    await ask();
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const base = fetchMock.getMockImplementation()!;
    fetchMock.mockImplementation(async (url: string, init: { body: string }) => {
      if (url.includes("/translate")) await gate;
      return base(url, init);
    });
    fireEvent.click(screen.getByText("lang-DE"));
    await waitFor(() => expect(text("translating")).toBe("true"));
    await ask(); // new message while the first translation is still running
    release();
    await waitFor(() => expect(text("translating")).toBe("false"));
    expect(screen.queryByText(/Frühere Nachrichten werden übersetzt/)).toBeNull();
  });

  it("BUG-015: a failed translation keeps the original text and shows a notice", async () => {
    installFetch(() => new Error("down"));
    mount();
    await ask();
    fireEvent.click(screen.getByText("lang-FR"));
    await waitFor(() => expect(text("failed")).toBe("true"));
    expect(screen.getByText("Fake answer.")).toBeTruthy();
    expect(screen.getByText(/Impossible de traduire les messages précédents/)).toBeTruthy();
  });

  it("BUG-015: a translating notice shows while the request is in flight", async () => {
    mount();
    await ask();
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    const base = fetchMock.getMockImplementation()!;
    fetchMock.mockImplementation(async (url: string, init: { body: string }) => {
      if (url.includes("/translate")) await gate;
      return base(url, init);
    });
    fireEvent.click(screen.getByText("lang-DE"));
    expect(await screen.findByText(/Frühere Nachrichten werden übersetzt/)).toBeTruthy();
    release();
    expect(await screen.findByText("[DE] Fake answer.")).toBeTruthy();
    await waitFor(() => expect(screen.queryByText(/Frühere Nachrichten werden übersetzt/)).toBeNull());
  });

  it("BUG-016: home questions and suggestion buttons follow the language switch both ways", async () => {
    mount();
    fireEvent.click(screen.getByText("lang-FR"));
    expect(screen.getByText("Comment fonctionne la vérification ?")).toBeTruthy();
    fireEvent.click(screen.getByText("lang-EN"));
    expect(screen.getByText("How does verification work?")).toBeTruthy();
    expect(screen.queryByText("Comment fonctionne la vérification ?")).toBeNull();

    await ask();
    expect(screen.getByRole("button", { name: "How do I list a room?" })).toBeTruthy();
    fireEvent.click(screen.getByText("lang-FR"));
    expect(screen.getByRole("button", { name: "Comment publier une chambre ?" })).toBeTruthy();
    fireEvent.click(screen.getByText("lang-EN"));
    expect(screen.getByRole("button", { name: "How do I list a room?" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Comment publier une chambre ?" })).toBeNull();
  });

  it("BUG-016: clicking a translated home question still sends the English text", async () => {
    mount();
    fireEvent.click(screen.getByText("lang-FR"));
    fireEvent.click(screen.getByText("Comment fonctionne la vérification ?"));
    await waitFor(() => expect(messageCalls()).toHaveLength(1));
    const body = JSON.parse(messageCalls()[0][1].body);
    expect(body.message).toBe("How does verification work?");
    expect(body.language).toBe("FR");
  });

  it("BUG-012: repeated New chat on an empty chat never archives anything", () => {
    mount();
    for (let i = 0; i < 5; i++) fireEvent.click(screen.getByText("new"));
    expect(text("history")).toBe("0");
    expect(JSON.parse(localStorage.getItem("zoiko-assistant-history") ?? "[]")).toHaveLength(0);
  });

  it("BUG-012: a real chat is archived once; empty chats after it are not", async () => {
    mount();
    await ask();
    fireEvent.click(screen.getByText("new"));
    fireEvent.click(screen.getByText("new"));
    fireEvent.click(screen.getByText("new"));
    expect(text("history")).toBe("1");
  });

  it("BUG-012: a language note alone does not make an empty chat archivable", () => {
    mount();
    fireEvent.click(screen.getByText("lang-DE"));
    fireEvent.click(screen.getByText("new"));
    expect(text("history")).toBe("0");
  });
});
