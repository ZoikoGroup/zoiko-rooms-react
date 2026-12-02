import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getConfig } from "@/assistant/config";
import { getModelGateway } from "@/assistant/intelligence/gateway-factory";
import { checkRateLimit } from "@/assistant/rate-limit";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const TranslateSchema = z.object({
  texts: z.array(z.string().max(8000)).min(1).max(40),
  language: z.enum(["EN", "DE", "FR", "ES", "PT"]),
  sessionId: z.string().min(1).max(200).optional(),
});

const LANGUAGE_NAMES = { EN: "English", DE: "German", FR: "French", ES: "Spanish", PT: "Portuguese" } as const;

function fail(status: number, detail: string) {
  return NextResponse.json({ ok: false, error: { status, detail } }, { status });
}

/** Strip a Markdown code fence the model may wrap around its JSON. */
function parseStringArray(raw: string, expected: number): string[] | null {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*|\s*```$/g, "");
  try {
    const parsed: unknown = JSON.parse(cleaned);
    if (Array.isArray(parsed) && parsed.length === expected && parsed.every((x) => typeof x === "string")) {
      return parsed as string[];
    }
  } catch {
    // fall through
  }
  return null;
}

/**
 * Translates earlier chat messages when the user switches the assistant's language,
 * so the whole thread follows the chosen language (not only new replies).
 */
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, "Request body must be valid JSON.");
  }
  const parsed = TranslateSchema.safeParse(body);
  if (!parsed.success) return fail(400, "The request body failed validation.");

  const { texts, language, sessionId } = parsed.data;
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const decision = checkRateLimit(`translate:${sessionId || forwarded || "unknown"}`, getConfig().rateLimit.anonymousRequestsPerMinute);
  if (!decision.allowed) return fail(429, `Rate limit exceeded. Retry after ${decision.retryAfterSeconds} seconds.`);

  let gateway;
  try {
    gateway = getModelGateway();
  } catch (err) {
    return fail(503, err instanceof Error ? err.message : "Assistant unavailable.");
  }

  const target = LANGUAGE_NAMES[language];
  const system =
    `You are a translation engine. Translate every string in the JSON array the user sends into ${target}. ` +
    "Keep Markdown formatting, line breaks, URLs, numbers, currency amounts, and proper names such as " +
    `'Zoiko Rooms', 'Ask Zoiko' and 'Room Passport' exactly as written. If a string is already in ${target}, ` +
    "return it unchanged. Reply with ONLY a JSON array of strings, the same length and order as the input, " +
    "with no commentary and no code fences.";

  try {
    const response = await gateway.generate({
      task_class: "guidance",
      system_prompt: system,
      messages: [{ role: "user", content: JSON.stringify(texts) }],
      stream: false,
      timeout_ms: 45000,
      max_tokens: 4000,
      temperature: 0,
    });
    const translated = parseStringArray(response.content, texts.length);
    if (!translated) {
      console.warn("[assistant][translate] unexpected model output:", response.content.slice(0, 200));
      return fail(502, "Couldn't translate the conversation.");
    }
    return NextResponse.json({ ok: true, texts: translated });
  } catch (err) {
    console.warn("[assistant][translate] provider call failed:", err instanceof Error ? err.message : err);
    return fail(502, "Couldn't translate the conversation.");
  }
}
