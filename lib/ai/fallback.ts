import type { AiProviderId } from "./types";

/**
 * OpenRouter retries on another free preset only when the error is one a different model
 * could plausibly fix: rate_limit (429), model_unavailable (400/404), server (5xx), network,
 * and empty (a reasoning model can spend its whole token budget thinking and return no
 * visible content, while another preset may answer normally).
 * Everything else stops immediately: auth (401/403), timeout (a 30s timeout would likely
 * repeat on the next model), missing_key, parse (the model answered but the text was not
 * usable JSON), aborted requests, and unknown statuses. OpenAI never falls back.
 */
export const OPENROUTER_FALLBACK_CODES: readonly string[] = [
  "rate_limit",
  "model_unavailable",
  "server",
  "network",
  "empty",
];

export function isFallbackEligible(error: { code: string }, provider: AiProviderId): boolean {
  return provider === "openrouter" && OPENROUTER_FALLBACK_CODES.includes(error.code);
}
