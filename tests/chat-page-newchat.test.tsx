// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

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

function mount() {
  return render(
    <RoleProvider>
      <ChatWidget />
    </RoleProvider>
  );
}

const box = () => screen.getByRole("textbox");
const sendBtn = () => screen.getByRole("button", { name: /send/i });

describe("BUG-012: /chat page creates conversations lazily", () => {
  let n = 0;
  beforeEach(() => {
    localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
    n = 0;
    Object.values(api).forEach((f) => f.mockReset());
    api.listConversations.mockResolvedValue([]);
    api.createConversation.mockImplementation(async () => ({ id: `c${++n}`, title: "New", messageCount: 0, createdAt: "", updatedAt: "" }));
    api.streamMessage.mockResolvedValue(undefined);
  });

  it("opening the page creates no conversation", async () => {
    mount();
    await waitFor(() => expect(api.listConversations).toHaveBeenCalled());
    expect(api.createConversation).not.toHaveBeenCalled();
  });

  it("opening / closing / reopening the page 3 times creates none", async () => {
    for (let i = 0; i < 3; i++) {
      const { unmount } = mount();
      await waitFor(() => expect(api.listConversations).toHaveBeenCalledTimes(i + 1));
      unmount();
    }
    expect(api.createConversation).not.toHaveBeenCalled();
  });

  it("pressing New chat repeatedly creates none", () => {
    mount();
    for (let i = 0; i < 5; i++) fireEvent.click(screen.getByRole("button", { name: /New chat/ }));
    expect(api.createConversation).not.toHaveBeenCalled();
  });

  it("the first message creates exactly one conversation and streams into it", async () => {
    mount();
    fireEvent.change(box(), { target: { value: "hello" } });
    fireEvent.click(sendBtn());
    await waitFor(() => expect(api.streamMessage).toHaveBeenCalledTimes(1));
    expect(api.createConversation).toHaveBeenCalledTimes(1);
    expect(api.streamMessage.mock.calls[0][0]).toBe("c1");
  });

  it("a second message in the same chat reuses the conversation", async () => {
    mount();
    fireEvent.change(box(), { target: { value: "one" } });
    fireEvent.click(sendBtn());
    await waitFor(() => expect(api.streamMessage).toHaveBeenCalledTimes(1));
    await waitFor(() => expect((box() as HTMLTextAreaElement).disabled).toBe(false));
    fireEvent.change(box(), { target: { value: "two" } });
    fireEvent.click(sendBtn());
    await waitFor(() => expect(api.streamMessage).toHaveBeenCalledTimes(2));
    expect(api.createConversation).toHaveBeenCalledTimes(1);
    expect(api.streamMessage.mock.calls.map((c) => c[0])).toEqual(["c1", "c1"]);
  });

  it("New chat after a message creates the next conversation only on the next send", async () => {
    mount();
    fireEvent.change(box(), { target: { value: "one" } });
    fireEvent.click(sendBtn());
    await waitFor(() => expect(api.streamMessage).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole("button", { name: /New chat/ }));
    expect(api.createConversation).toHaveBeenCalledTimes(1);
    fireEvent.change(box(), { target: { value: "two" } });
    fireEvent.click(sendBtn());
    await waitFor(() => expect(api.streamMessage).toHaveBeenCalledTimes(2));
    expect(api.streamMessage.mock.calls.map((c) => c[0])).toEqual(["c1", "c2"]);
  });

  it("send is enabled before any conversation exists", () => {
    mount();
    fireEvent.change(box(), { target: { value: "x" } });
    expect((sendBtn() as HTMLButtonElement).disabled).toBe(false);
  });

  it("if creating the conversation fails the user sees an error and nothing is streamed", async () => {
    api.createConversation.mockRejectedValue(new Error("boom"));
    mount();
    fireEvent.change(box(), { target: { value: "hello" } });
    fireEvent.click(sendBtn());
    await waitFor(() => expect(screen.getAllByText(/Connection lost/).length).toBeGreaterThan(0));
    expect(api.streamMessage).not.toHaveBeenCalled();
  });
});
