import "server-only";
import { serverEnv } from "@/lib/env";

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

export class GeminiUnavailableError extends Error {}

/**
 * Calls Gemini server-side and returns the parsed JSON response.
 * The API key is sent in a header and never reaches the browser.
 */
export async function generateJson(prompt: string): Promise<{ data: unknown; model: string }> {
  const key = serverEnv.geminiKey();
  if (!key) throw new GeminiUnavailableError("GEMINI_API_KEY is not configured");
  const model = serverEnv.geminiModel();

  const res = await fetch(`${GEMINI_BASE}/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.4, responseMimeType: "application/json" },
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(30_000),
  });

  if (!res.ok) throw new GeminiUnavailableError(`Gemini responded with HTTP ${res.status}`);

  const body = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  if (!text) throw new GeminiUnavailableError("Gemini returned an empty response");

  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, "");
  try {
    return { data: JSON.parse(cleaned), model };
  } catch {
    throw new GeminiUnavailableError("Gemini returned malformed JSON");
  }
}
