// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { VoiceButton } from "../components/assistant/VoiceButton";
import { speak, spokenText, stopSpeaking } from "../components/assistant/speech";

class FakeRecognition {
  static last: FakeRecognition;
  lang = "";
  continuous = false;
  interimResults = false;
  onresult: ((event: unknown) => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  constructor() {
    FakeRecognition.last = this;
  }
  start() {}
  stop() {
    this.onend?.();
  }
  abort() {
    this.onend?.();
  }
}

function Box({ onSpoken = () => {} }: { onSpoken?: (text: string) => void }) {
  const [draft, setDraft] = useState("");
  return (
    <>
      <input aria-label="box" value={draft} onChange={(e) => setDraft(e.target.value)} />
      <VoiceButton active disabled={false} draft={draft} language="EN" t={(s) => s} onDraft={setDraft} onSpoken={onSpoken} />
    </>
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Voice input", () => {
  it("sends the words once the visitor stops speaking", () => {
    vi.stubGlobal("SpeechRecognition", FakeRecognition);
    const sent = vi.fn();
    render(<Box onSpoken={sent} />);
    fireEvent.click(screen.getByRole("button", { name: "Start voice input" }));
    act(() => FakeRecognition.last.onresult?.({ results: [[{ transcript: "rooms in london" }]] }));
    expect((screen.getByLabelText("box") as HTMLInputElement).value).toBe("rooms in london");
    expect(sent).not.toHaveBeenCalled();
    act(() => FakeRecognition.last.onend?.()); // the browser ends it after a pause
    expect(sent).toHaveBeenCalledExactlyOnceWith("rooms in london");
  });

  it("does not send when the visitor types over the words", () => {
    vi.stubGlobal("SpeechRecognition", FakeRecognition);
    const sent = vi.fn();
    render(<Box onSpoken={sent} />);
    fireEvent.click(screen.getByRole("button", { name: "Start voice input" }));
    act(() => FakeRecognition.last.onresult?.({ results: [[{ transcript: "rooms in london" }]] }));
    fireEvent.change(screen.getByLabelText("box"), { target: { value: "rooms in leeds" } });
    act(() => FakeRecognition.last.onend?.());
    expect(sent).not.toHaveBeenCalled();
  });

  it("says when the microphone is blocked", () => {
    vi.stubGlobal("SpeechRecognition", FakeRecognition);
    render(<Box />);
    fireEvent.click(screen.getByRole("button", { name: "Start voice input" }));
    act(() => {
      FakeRecognition.last.onerror?.({ error: "not-allowed" });
      FakeRecognition.last.onend?.();
    });
    expect(screen.getByRole("status").textContent).toContain("Microphone access is blocked");
  });
});

describe("Speaker", () => {
  it("reads text without Markdown symbols or link addresses", () => {
    expect(spokenText("**Rooms** in [London](/find) [1]\n| Area | Price |\n| --- | --- |\n| OH | USD 845 |")).toBe(
      "Rooms in London Area Price . OH USD 845 ."
    );
  });

  it("queues one sentence at a time in the chosen language, preferring a voice on the device", () => {
    const spoken: Array<{ text: string; lang: string }> = [];
    vi.stubGlobal("SpeechSynthesisUtterance", class {
      lang = "";
      constructor(public text: string) {}
    });
    vi.stubGlobal("speechSynthesis", {
      cancel: vi.fn(),
      getVoices: () => [
        { lang: "de-AT", localService: false },
        { lang: "de-DE", localService: true },
      ],
      speak: (u: { text: string; lang: string }) => spoken.push(u),
    });
    speak("m1", "Erster Satz. Zweiter Satz.", "DE");
    expect(spoken.map((u) => [u.text, u.lang])).toEqual([["Erster Satz.", "de-DE"], ["Zweiter Satz.", "de-DE"]]);
    stopSpeaking();
  });
});
