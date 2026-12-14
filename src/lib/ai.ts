/**
 * Grounding context is per-company now: see companyContext() in
 * "@/lib/company". DO_SUPPLY_CONTEXT remains only as the example preset's
 * context for any caller that has not been threaded a profile yet.
 */
import { companyContext, DO_SUPPLY_PROFILE } from "@/lib/company";

export const DO_SUPPLY_CONTEXT = companyContext(DO_SUPPLY_PROFILE);

export const JSON_ONLY_INSTRUCTION =
  "Respond with a single valid JSON object only. No markdown fences, no commentary before or after. Every string you output must be finished content (not placeholders like '...').";

/* ------------------------------------------------------------------ */
/* LLM provider                                                        */
/*                                                                     */
/* Any OpenAI-compatible /chat/completions endpoint, configured with   */
/* LLM_BASE_URL, LLM_API_KEY and LLM_MODEL. No config file, so the     */
/* same code runs in local dev, Docker and Railway.                    */
/* ------------------------------------------------------------------ */

type LlmMessage = { role: "system" | "user" | "assistant"; content: string };

type LlmConfig = { endpoint: string; apiKey: string; model: string };

const REQUEST_TIMEOUT_MS = 90_000;

function llmConfig(): LlmConfig {
  const baseUrl = (process.env.LLM_BASE_URL || "").trim().replace(/\/+$/, "");
  const apiKey = (process.env.LLM_API_KEY || "").trim();
  const model = (process.env.LLM_MODEL || "").trim();

  const missing = [
    baseUrl ? null : "LLM_BASE_URL",
    apiKey ? null : "LLM_API_KEY",
    model ? null : "LLM_MODEL",
  ].filter(Boolean) as string[];

  if (missing.length > 0) {
    throw new Error(
      `LLM provider is not configured (missing ${missing.join(", ")}). ` +
        "Set LLM_BASE_URL to an OpenAI-compatible base URL (for example " +
        "https://api.deepseek.com/v1), plus LLM_API_KEY and LLM_MODEL."
    );
  }

  return {
    endpoint: baseUrl.endsWith("/chat/completions")
      ? baseUrl
      : `${baseUrl}/chat/completions`,
    apiKey,
    model,
  };
}

/** Run a chat completion and return the text content. Throws on empty. */
export async function chat(
  system: string,
  user: string,
  maxTokensHint = "be thorough but efficient"
): Promise<string> {
  const { endpoint, apiKey, model } = llmConfig();

  const messages: LlmMessage[] = [
    { role: "system", content: `${system}\n\n${maxTokensHint}` },
    { role: "user", content: user },
  ];

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ model, messages }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    cache: "no-store",
  });

  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).trim().slice(0, 300);
    throw new Error(
      `LLM request failed (HTTP ${res.status})${detail ? `: ${detail}` : ""}`
    );
  }

  const payload = (await res.json()) as {
    choices?: { message?: { content?: unknown } }[];
  };
  const content = payload.choices?.[0]?.message?.content;
  const text = typeof content === "string" ? content.trim() : "";
  if (!text) throw new Error("Empty response from model");
  return text;
}

/** Tolerant JSON extraction — handles fences or stray prose. */
export function parseJsonLoose<T>(raw: string): T {
  let text = raw.trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start > 0 || end < text.length - 1) {
    if (start !== -1 && end !== -1 && end > start) {
      text = text.slice(start, end + 1);
    }
  }
  return JSON.parse(text) as T;
}

/**
 * Best guess at the real client address behind Railway's proxy. A client can
 * put anything at the front of X-Forwarded-For, so prefer the proxy's own
 * X-Real-IP and otherwise take the last hop, which the proxy appended.
 */
export function clientIp(req: Request): string {
  const real = req.headers.get("x-real-ip")?.trim();
  if (real) return real;
  const hops = (req.headers.get("x-forwarded-for") || "").split(",").map((h) => h.trim()).filter(Boolean);
  return hops.length ? hops[hops.length - 1] : "local";
}

/** Fixed-window, in-memory limiter. One bucket per key, so scope keys per route. */
const rateBuckets = new Map<string, { count: number; reset: number }>();

export function rateLimit(key: string, limit = 30, windowMs = 60_000): boolean {
  const now = Date.now();
  if (rateBuckets.size > 5000) {
    for (const [k, b] of rateBuckets) if (now > b.reset) rateBuckets.delete(k);
  }
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.reset) {
    rateBuckets.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}

/**
 * A cap shared by every visitor, so many addresses together cannot run up the
 * cost of a paid tool or flood the sales team. Defaults to per hour.
 */
export function globalLimit(scope: string, limit: number, windowMs = 3_600_000): boolean {
  return rateLimit(`global:${scope}`, limit, windowMs);
}

export const BUSY_RESPONSE = {
  error: "The demo has reached its hourly limit for this tool. Please try again in a little while.",
  code: "rate",
} as const;

/* Passcode guessing: only wrong guesses count, and too many lock the address out for a while. */
const failedGuesses = new Map<string, { count: number; reset: number }>();
const GUESS_LIMIT = 10;
const GUESS_WINDOW_MS = 10 * 60_000;

export function guessesBlocked(ip: string): boolean {
  const b = failedGuesses.get(ip);
  return Boolean(b && Date.now() <= b.reset && b.count >= GUESS_LIMIT);
}

export function recordFailedGuess(ip: string): void {
  const now = Date.now();
  const b = failedGuesses.get(ip);
  if (!b || now > b.reset) failedGuesses.set(ip, { count: 1, reset: now + GUESS_WINDOW_MS });
  else b.count += 1;
}
