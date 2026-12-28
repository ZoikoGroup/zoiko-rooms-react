"use client";

/** Reading answers aloud with the browser's own voices. One thing is read at a time. */
import { useSyncExternalStore } from "react";

export const SPEECH_LOCALES = { EN: "en-GB", DE: "de-DE", FR: "fr-FR", ES: "es-ES", PT: "pt-PT" } as const;
export type SpeechLanguage = keyof typeof SPEECH_LOCALES;

export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

/** Markdown as natural text, so symbols and links are not read out. */
export function spokenText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\((?:https?:\/\/|\/)[^)\s]*\)/g, "$1")
    .replace(/\[[^\]]*\]/g, " ") // citation marks such as [1]
    .replace(/^\s*\|?[\s:|-]*-{3,}[\s:|-]*\|?\s*$/gm, "") // table and horizontal rules
    .replace(/\|\s*$/gm, ".") // a table row ends like a sentence
    .replace(/^\s*(?:#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
    .replace(/[`*_~|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

let speaking: string | null = null;
let readAloud = false;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());

function setSpeaking(id: string | null) {
  speaking = id;
  emit();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export function stopSpeaking() {
  if (!canSpeak()) return;
  window.speechSynthesis.cancel();
  setSpeaking(null);
}

/** Some browsers only let a page speak later if it first spoke during a tap or key press. */
export function primeSpeech() {
  if (canSpeak()) window.speechSynthesis.speak(new SpeechSynthesisUtterance(""));
}

export function speak(id: string, markdown: string, language: SpeechLanguage = "EN") {
  if (!canSpeak()) return;
  stopSpeaking();
  const text = spokenText(markdown);
  if (!text) return;
  const locale = SPEECH_LOCALES[language];
  // A voice installed on the device is preferred: the text then stays on it.
  const matching = window.speechSynthesis.getVoices().filter((voice) => voice.lang.startsWith(locale.slice(0, 2)));
  const voice = matching.find((item) => item.localService) ?? matching[0];
  // Some browsers cut off long utterances, so each sentence is queued on its own.
  const sentences = text.match(/[^.!?]+(?:[.!?]+(?=\s|$)|[.!?]+|$)/g) ?? [text];
  setSpeaking(id);
  sentences.forEach((sentence, index) => {
    const utterance = new SpeechSynthesisUtterance(sentence.trim());
    utterance.lang = voice?.lang ?? locale;
    if (voice) utterance.voice = voice;
    if (index === sentences.length - 1) {
      utterance.onend = utterance.onerror = () => {
        if (speaking === id) setSpeaking(null);
      };
    }
    window.speechSynthesis.speak(utterance);
  });
}

/** "Read answers aloud". Off until the visitor asks: typed questions never make a sound by themselves. */
export function setReadAloud(on: boolean) {
  readAloud = on;
  if (!on) stopSpeaking();
  emit();
}

export const useReadAloud = () => useSyncExternalStore(subscribe, () => readAloud, () => false);

export const useSpeakingId = () => useSyncExternalStore(subscribe, () => speaking, () => null);

export const useCanSpeak = () => useSyncExternalStore(subscribe, canSpeak, () => false);
