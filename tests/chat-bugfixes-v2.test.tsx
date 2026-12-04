// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { LanguageProvider } from "../lib/i18n/LanguageProvider";
import { ChatProvider, useChatContext } from "../components/assistant/ChatProvider";
import { ChatPanel } from "../components/assistant/ChatPanel";
import { translations } from "../lib/i18n/translations";
import { appendMessage, createConversation, getConversation, resetStoreForTests } from "../assistant/platform/store";

const api = vi.hoisted(() => ({
  listConversations: vi.fn(),
  getConversation: vi.fn(),
  createConversation: vi.fn(),
  deleteConversation: vi.fn(),
  streamMessage: vi.fn(),
}));
vi.mock("../components/chat/api", () => api);
import { ChatWidget } from "../components/chat/ChatWidget";
import { RoleProvider } from "../components/chat/RoleProvider";

function LangButtons() {
  const { setLanguage } = useChatContext();
  return (
    <div>
      {(["EN", "DE", "FR", "ES", "PT"] as const).map((c) => (
        <button key={c} onClick={() => setLanguage(c)}>
          lang-{c}
        </button>
      ))}
    </div>
  );
}

function mountAssistant() {
  render(
    <LanguageProvider>
      <ChatProvider>
        <LangButtons />
        <ChatPanel />
      </ChatProvider>
    </LanguageProvider>
  );
}

const HOME_KEYS = [
  "Hello! I'm Ask Zoiko",
  "Your Zoiko Rooms assistant.",
  "How can I help you today?",
  "Find a room",
  "List a room",
  "Payments & listing fees",
  "Verification & safety",
  "Rules & compliance",
  "Account help",
  "Search, filter and application guidance",
  "Popular questions",
  "See all",
  "Ask me anything about rooms, listings, payments, or rules…",
];

describe("BUG-025: assistant home screen follows the language", () => {
  beforeEach(() => {
    localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
    Element.prototype.scrollTo = vi.fn() as never;
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (q: string) => ({ matches: q.includes("reduced-motion"), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false, onchange: null }),
    });
    vi.stubGlobal("fetch", vi.fn());
  });

  for (const lang of ["DE", "FR", "ES", "PT"] as const) {
    it(`every home string has a ${lang} translation`, () => {
      const missing = HOME_KEYS.filter((k) => !translations[lang][k] || translations[lang][k] === k);
      expect(missing).toEqual([]);
    });

    it(`home screen is shown in ${lang}`, () => {
      mountAssistant();
      fireEvent.click(screen.getByText(`lang-${lang}`));
      for (const key of HOME_KEYS.filter((k) => !k.startsWith("Ask me anything"))) {
        expect(screen.getAllByText((c) => c.includes(translations[lang][key])).length, `${lang}: ${key}`).toBeGreaterThan(0);
      }
      expect(screen.queryByText("Popular questions")).toBeNull();
      expect(screen.queryByText("Account help")).toBeNull();
      expect(screen.getByLabelText("Message Ask Zoiko")).toHaveProperty("placeholder", translations[lang]["Ask me anything about rooms, listings, payments, or rules…"]);
    });
  }

  it("Spanish -> English restores the English home screen", () => {
    mountAssistant();
    fireEvent.click(screen.getByText("lang-ES"));
    fireEvent.click(screen.getByText("lang-EN"));
    expect(screen.getByText("Popular questions")).toBeTruthy();
    expect(screen.getByText("Verification & safety")).toBeTruthy();
  });
});

describe("BUG-024: an empty answer is reported, not shown as nothing", () => {
  beforeEach(() => {
    localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
    Element.prototype.scrollTo = vi.fn() as never;
  });

  it("the Verification & safety card with an empty answer shows an error and no blank bubble", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ answer: "   ", citations: [] }) }));
    mountAssistant();
    fireEvent.click(screen.getByRole("button", { name: /Verification & safety/ }));
    expect(await screen.findByText("The assistant didn't return an answer. Please try again.")).toBeTruthy();
    // only the error banner is rendered with that class: no (blank) assistant bubble
    expect(document.querySelectorAll(".animate-chat-msg-left").length).toBe(1);
  });

  it("the error is shown in the chosen language", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ answer: "", citations: [] }) }));
    mountAssistant();
    fireEvent.click(screen.getByText("lang-FR"));
    fireEvent.click(screen.getByRole("button", { name: /Vérification et sécurité/ }));
    expect(await screen.findByText("L'assistant n'a pas fourni de réponse. Veuillez réessayer.")).toBeTruthy();
  });

  it("the card gets the same answer as typing the question after Hi", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ answer: "Verification has three steps.", citations: [] }) });
    vi.stubGlobal("fetch", fetchMock);
    mountAssistant();
    fireEvent.click(screen.getByRole("button", { name: /Verification & safety/ }));
    expect(await screen.findByText("Verification has three steps.")).toBeTruthy();
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.message).toBe("How does ID, property and host verification work?");
  });
});

describe("BUG-036: /chat conversations are titled from the first question", () => {
  beforeEach(() => resetStoreForTests());

  it("an empty conversation is 'New chat' until the first user message", () => {
    const c = createConversation({ ownerId: "u1", ownerRole: "user" });
    expect(c.title).toBe("New chat");
    appendMessage(c.id, "u1", { role: "user", content: "How do I list a room in Manchester?" });
    expect(getConversation(c.id, "u1")!.title).toBe("How do I list a room in Manchester?");
  });

  it("later messages do not rename it, and assistant messages never do", () => {
    const c = createConversation({ ownerId: "u1", ownerRole: "user" });
    appendMessage(c.id, "u1", { role: "assistant", content: "Hello" });
    expect(getConversation(c.id, "u1")!.title).toBe("New chat");
    appendMessage(c.id, "u1", { role: "user", content: "First question" });
    appendMessage(c.id, "u1", { role: "user", content: "Second question" });
    expect(getConversation(c.id, "u1")!.title).toBe("First question");
  });

  it("long first questions are shortened", () => {
    const c = createConversation({ ownerId: "u1", ownerRole: "user" });
    appendMessage(c.id, "u1", { role: "user", content: "x".repeat(200) });
    expect(getConversation(c.id, "u1")!.title.length).toBeLessThanOrEqual(49);
  });

  it("a conversation created with a first message keeps its title", () => {
    const c = createConversation({ ownerId: "u1", ownerRole: "user", firstMessage: "Payments?" });
    appendMessage(c.id, "u1", { role: "user", content: "Something else" });
    expect(getConversation(c.id, "u1")!.title).toBe("Payments?");
  });

  it("two chats get two different titles", () => {
    const a = createConversation({ ownerId: "u1", ownerRole: "user" });
    const b = createConversation({ ownerId: "u1", ownerRole: "user" });
    appendMessage(a.id, "u1", { role: "user", content: "Question A" });
    appendMessage(b.id, "u1", { role: "user", content: "Question B" });
    expect([getConversation(a.id, "u1")!.title, getConversation(b.id, "u1")!.title]).toEqual(["Question A", "Question B"]);
  });
});

describe("BUG-037: the /chat history drawer is positioned inside the chat on mobile", () => {
  beforeEach(() => {
    localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
    Object.values(api).forEach((f) => f.mockReset());
    api.listConversations.mockResolvedValue([{ id: "c1", title: "A question", messageCount: 2, createdAt: "", updatedAt: "" }]);
  });

  it("the chat container is the positioning context for the drawer", async () => {
    const { container } = render(
      <RoleProvider>
        <ChatWidget />
      </RoleProvider>
    );
    await waitFor(() => expect(api.listConversations).toHaveBeenCalled());
    expect((container.firstElementChild as HTMLElement).className).toMatch(/\brelative\b/);
  });

  it("opening the drawer shows a close button that closes it", async () => {
    render(
      <RoleProvider>
        <ChatWidget />
      </RoleProvider>
    );
    await screen.findByText("A question");
    fireEvent.click(screen.getByLabelText("Toggle history"));
    const drawer = screen.getByText("Chats").closest("div")!.parentElement as HTMLElement;
    expect(drawer.className).toMatch(/absolute/);
    fireEvent.click(screen.getByText("✕"));
    expect(drawer.className).toMatch(/hidden/);
  });
});
