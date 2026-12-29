"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { LoaderCircle, Mic, Square } from "lucide-react";
import { AUDIO_TYPES, MAX_MESSAGE_LENGTH, MAX_RECORDING_SECONDS } from "./voice-limits";
import { primeSpeech, SPEECH_LOCALES, stopSpeaking, type SpeechLanguage } from "./speech";

/** The browser's own speech recognition, which writes words as they are spoken. Not in every browser. */
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type SpeechWindow = { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

const recognitionType = () =>
  (window as unknown as SpeechWindow).SpeechRecognition ?? (window as unknown as SpeechWindow).webkitSpeechRecognition;
const canRecord = () => typeof window.MediaRecorder !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);
const canDictate = () => Boolean(recognitionType()) || canRecord();
const joined = (before: string, spoken: string) => `${before} ${spoken}`.trim().slice(0, MAX_MESSAGE_LENGTH);

const BLOCKED = "Microphone access is blocked. Allow it in your browser, or type instead.";
const NO_MICROPHONE = "No working microphone was found. Please type instead.";
const NOT_HEARD = "I didn’t catch that. Please try again or type.";
const UNAVAILABLE = "Voice input isn’t available right now. Please type instead.";
const TOO_SHORT = "That was too short. Press the microphone, speak, then press stop.";
const never = () => () => {};

interface Props {
  /** False when the message box is out of sight: the microphone must not stay on. */
  active: boolean;
  disabled: boolean;
  /** What is in the message box now. */
  draft: string;
  language: SpeechLanguage;
  /** Translate a UI string into the assistant's language. */
  t: (text: string) => string;
  /** Replaces what is in the message box. */
  onDraft: (value: string) => void;
  /** The visitor has finished speaking: send this. */
  onSpoken: (value: string) => void;
}

/**
 * Turns speech into a message and sends it, with no send button to press. Where the browser can
 * recognise speech, words appear while they are spoken and a pause ends the message. Elsewhere a
 * short recording is transcribed and sent after stop.
 */
export function VoiceButton({ active, disabled, draft, language, t, onDraft, onSpoken }: Props) {
  const supported = useSyncExternalStore(never, canDictate, () => false);
  const [state, setState] = useState<"idle" | "starting" | "listening" | "recording" | "working">("idle");
  const [notice, setNotice] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  const discard = useRef(false);
  const live = useRef<Recognition | null>(null);
  /** What live recognition last put in the box. Anything else there means the visitor changed it. */
  const written = useRef("");
  const liveFailed = useRef(false);
  const wanted = useRef(active);
  // The box may have been edited while the recording was being processed.
  const latest = useRef({ draft, onDraft, onSpoken });
  useEffect(() => {
    latest.current = { draft, onDraft, onSpoken };
    wanted.current = active;
  });

  // Sending or typing during live recognition ends it, so later words don't overwrite the box.
  useEffect(() => {
    if (!live.current || draft === written.current) return;
    live.current.abort();
  }, [draft]);

  useEffect(() => {
    if (active) return;
    discard.current = true;
    live.current?.abort();
    if (recorder.current?.state === "recording") recorder.current.stop();
  }, [active]);
  useEffect(
    () => () => {
      wanted.current = false;
      discard.current = true;
      live.current?.abort();
      if (recorder.current?.state === "recording") recorder.current.stop();
    },
    [],
  );

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  function start() {
    setNotice("");
    stopSpeaking();
    primeSpeech(); // while this is still a click, so the answer may be spoken later
    const Type = recognitionType();
    if (Type && !(liveFailed.current && canRecord())) dictate(new Type());
    else void record();
  }

  function stop() {
    if (live.current) live.current.stop();
    else recorder.current?.stop();
  }

  function dictate(recognition: Recognition) {
    const before = draft.trim();
    let heard = false;
    let failure = "";
    written.current = draft;
    // The visitor's own accent when it matches the assistant's language.
    const locale = SPEECH_LOCALES[language];
    recognition.lang = navigator.language.startsWith(locale.slice(0, 2)) ? navigator.language : locale;
    recognition.continuous = false; // a pause ends the message
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      if (live.current !== recognition || latest.current.draft !== written.current) return;
      const spoken = Array.from(event.results, (result) => result[0].transcript.trim()).join(" ").trim();
      if (!spoken) return;
      heard = true;
      written.current = joined(before, spoken);
      latest.current = { ...latest.current, draft: written.current };
      latest.current.onDraft(written.current);
    };
    recognition.onerror = (event) => {
      failure = event.error;
    };
    const limit = setTimeout(() => recognition.stop(), MAX_RECORDING_SECONDS * 1000);
    recognition.onend = () => {
      clearTimeout(limit);
      if (live.current !== recognition) return;
      live.current = null;
      setState("idle");
      if (failure === "aborted") return;
      if (heard) {
        // Not if the chat was closed, or the box was changed by hand meanwhile.
        if (wanted.current && latest.current.draft === written.current) latest.current.onSpoken(written.current);
      } else if (failure === "not-allowed") setNotice(BLOCKED);
      else if (failure === "audio-capture") setNotice(NO_MICROPHONE);
      else if (failure && failure !== "no-speech") {
        // The browser's speech service can't be reached here, so record instead.
        liveFailed.current = true;
        if (canRecord() && wanted.current) void record();
        else setNotice(UNAVAILABLE);
      } else setNotice(NOT_HEARD);
    };
    try {
      recognition.start();
    } catch {
      clearTimeout(limit);
      liveFailed.current = true;
      void record();
      return;
    }
    live.current = recognition;
    setState("listening");
  }

  async function record() {
    setState("starting");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (error) {
      setState("idle");
      setNotice((error as Error).name === "NotAllowedError" ? BLOCKED : NO_MICROPHONE);
      return;
    }
    const release = () => stream.getTracks().forEach((track) => track.stop());
    const type = AUDIO_TYPES.find((item) => MediaRecorder.isTypeSupported(item));
    // The visitor may have closed the chat while the browser was asking for permission.
    if (!wanted.current || !type) {
      release();
      setState("idle");
      return;
    }

    const next = new MediaRecorder(stream, { mimeType: type, audioBitsPerSecond: 32_000 });
    const chunks: Blob[] = [];
    const startedAt = Date.now();
    const limit = setTimeout(() => next.state === "recording" && next.stop(), MAX_RECORDING_SECONDS * 1000);
    next.ondataavailable = (event) => chunks.push(event.data);
    next.onstop = async () => {
      clearTimeout(limit);
      release();
      if (discard.current || Date.now() - startedAt < 500) {
        setState("idle");
        if (!discard.current) setNotice(TOO_SHORT);
        return;
      }
      setState("working");
      try {
        const response = await fetch(`/api/public/assistant/transcribe?language=${language}`, {
          method: "POST",
          headers: { "Content-Type": type },
          body: new Blob(chunks, { type }),
          signal: AbortSignal.timeout(30_000),
        });
        if (!response.ok) throw new Error("transcription failed");
        const { text } = (await response.json()) as { text: string };
        if (discard.current) return;
        if (!text) {
          setNotice(NOT_HEARD);
          return;
        }
        const message = joined(latest.current.draft.trim(), text);
        latest.current.onDraft(message);
        latest.current.onSpoken(message);
      } catch {
        setNotice(UNAVAILABLE);
      } finally {
        setState("idle");
      }
    };
    discard.current = false;
    recorder.current = next;
    next.start();
    setState("recording");
  }

  if (!supported) return null;
  const recording = state === "listening" || state === "recording";
  const busy = state === "starting" || state === "working";
  const status = state === "listening"
    ? "Listening… your message sends when you pause."
    : state === "recording"
      ? "Listening… press stop when you’re done."
    : state === "working"
      ? "Turning speech into text…"
      : notice;

  return (
    <div className="mb-0.5 shrink-0">
      <button
        type="button"
        disabled={busy || (disabled && !recording)}
        onClick={recording ? stop : start}
        aria-label={recording ? "Stop recording" : "Start voice input"}
        title={recording ? "Stop recording" : "Start voice input"}
        className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors disabled:opacity-50 ${
          recording ? "bg-brand-red text-white" : "hover:bg-[var(--color-hover-overlay)]"
        }`}
        style={{ color: recording ? undefined : "var(--color-gray-600)" }}
      >
        {recording ? (
          <Square aria-hidden="true" className="h-4 w-4 fill-current" />
        ) : busy ? (
          <LoaderCircle aria-hidden="true" className="h-[18px] w-[18px] animate-spin motion-reduce:animate-none" />
        ) : (
          <Mic aria-hidden="true" className="h-[18px] w-[18px]" />
        )}
      </button>
      {/* Always present, so screen readers hear each change. It sits above the whole message box, never over the words. */}
      <p
        role="status"
        className={`absolute bottom-full right-0 z-10 mb-2 w-60 rounded-lg border px-2 py-1 text-xs leading-4 shadow-md ${status ? "" : "sr-only"}`}
        style={{
          backgroundColor: "var(--color-menu-bg)",
          borderColor: "var(--color-menu-border)",
          color: "var(--color-menu-item-text)",
        }}
      >
        {status ? t(status) : ""}
      </p>
    </div>
  );
}
