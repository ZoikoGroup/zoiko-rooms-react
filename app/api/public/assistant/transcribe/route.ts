import { NextRequest, NextResponse } from "next/server";
import { AUDIO_TYPES, MAX_AUDIO_BYTES } from "@/components/assistant/voice-limits";
import { checkRateLimit } from "@/assistant/rate-limit";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const TRANSCRIBE_URL = "https://api.groq.com/openai/v1/audio/transcriptions";
const PER_MINUTE = 6;

function fail(status: number, detail: string) {
  return NextResponse.json({ ok: false, error: { status, detail } }, { status });
}

/**
 * Turns one short recording into text, for browsers that can't recognise speech
 * themselves. The audio is passed through to Groq and is never stored or logged.
 */
export async function POST(request: NextRequest) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return fail(503, "Voice input is unavailable.");

  const type = (request.headers.get("content-type") ?? "").split(";")[0].trim();
  if (!(AUDIO_TYPES as readonly string[]).includes(type)) return fail(415, "Unsupported audio type.");

  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const decision = checkRateLimit(`transcribe:${forwarded || request.headers.get("x-real-ip") || "unknown"}`, PER_MINUTE);
  if (!decision.allowed) return fail(429, "Too many requests. Please wait.");

  if (Number(request.headers.get("content-length") ?? 0) > MAX_AUDIO_BYTES) return fail(413, "The recording is too long.");
  const audio = await request.arrayBuffer();
  if (audio.byteLength === 0) return fail(400, "The recording is empty.");
  if (audio.byteLength > MAX_AUDIO_BYTES) return fail(413, "The recording is too long.");

  const language = request.nextUrl.searchParams.get("language")?.toLowerCase() ?? "";
  const form = new FormData();
  form.set("file", new Blob([audio], { type }), `speech.${type.split("/")[1]}`);
  form.set("model", "whisper-large-v3-turbo");
  form.set("language", ["en", "de", "fr", "es", "pt"].includes(language) ? language : "en");
  form.set("response_format", "verbose_json");

  try {
    const response = await fetch(TRANSCRIBE_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) {
      console.warn("[assistant][transcribe] provider status:", response.status);
      return fail(503, "Voice input is unavailable.");
    }
    const result = (await response.json()) as { text?: string; segments?: { text: string; no_speech_prob: number }[] };
    // Given silence or noise, the model tends to invent phrases such as "Thank you". Drop those parts.
    const spoken = result.segments?.filter((segment) => segment.no_speech_prob < 0.6).map((segment) => segment.text);
    return NextResponse.json({ ok: true, text: (spoken ? spoken.join("") : (result.text ?? "")).trim() });
  } catch (error) {
    console.warn("[assistant][transcribe] provider call failed:", (error as Error).name);
    return fail(503, "Voice input is unavailable.");
  }
}
