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
  const { messages, history, newConversation, language, setLanguage, sendMessage } = useChatContext();
  return (
    <div>
      <span data-testid="count">{messages.length}</span>
      <span data-testid="history">{history.length}</span>
      <span data-testid="lang">{language}</span>
      <span data-testid="notes">{messages.filter((m) => m.id.startsWith("sys_lang_")).length}</span>
      <span data-testid="last">{messages[messages.length - 1]?.content ?? ""}</span>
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

describe("widget: language switch + new chat", () => {
  beforeEach(() => {
    localStorage.clear();
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (query: string) => ({ matches: query.includes("reduced-motion"), media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false, onchange: null }),
    });
    Element.prototype.scrollIntoView = vi.fn();
    Element.prototype.scrollTo = vi.fn() as never;
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ answer: "Fake answer.", citations: [], suggestions: ["How do I list a room?"] }),
      })
    );
  });

  async function ask() {
    const before = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls.length;
    fireEvent.click(screen.getByText("send"));
    await waitFor(() => expect((fetch as unknown as ReturnType<typeof vi.fn>).mock.calls.length).toBe(before + 1));
    await waitFor(() => expect(screen.getAllByText("Fake answer.").length).toBeGreaterThan(0));
    await act(async () => {});
  }

  it("BUG-015: switching language mid-chat adds a translated note, history untouched", async () => {
    mount();
    await ask();
    const before = Number(text("count"));
    fireEvent.click(screen.getByText("lang-FR"));
    expect(text("lang")).toBe("FR");
    expect(Number(text("count"))).toBe(before + 1);
    expect(text("last")).toMatch(/Français/);
    expect(text("last")).toMatch(/Langue modifiée/);
    expect(screen.getByText("Fake answer.")).toBeTruthy();
    expect(screen.getAllByText("How do payments work?").length).toBeGreaterThan(0);
  });

  it("BUG-015: each language produces its own note; back to English too", async () => {
    mount();
    await ask();
    for (const [code, re] of [
      ["DE", /Sprache geändert/],
      ["ES", /Idioma cambiado/],
      ["PT", /Idioma alterado/],
      ["EN", /Language changed/],
    ] as const) {
      fireEvent.click(screen.getByText(`lang-${code}`));
      expect(text("last")).toMatch(re);
    }
    expect(text("notes")).toBe("4");
  });

  it("BUG-015: no note on an empty chat, nor when re-selecting the same language", async () => {
    mount();
    fireEvent.click(screen.getByText("lang-FR"));
    expect(text("notes")).toBe("0");
    await ask();
    fireEvent.click(screen.getByText("lang-FR"));
    expect(text("notes")).toBe("0");
  });

  it("BUG-015: the next reply is requested in the newly chosen language", async () => {
    mount();
    await ask();
    fireEvent.click(screen.getByText("lang-FR"));
    await ask();
    const bodies = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls.map((c) => JSON.parse(c[1].body));
    expect(bodies[0].language).toBe("EN");
    expect(bodies[1].language).toBe("FR");
    expect(bodies[1].history.every((h: { role: string }) => h.role !== "system")).toBe(true);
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
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    const body = JSON.parse((fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0][1].body);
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
