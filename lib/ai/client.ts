import { isFallbackEligible } from "./fallback";
import { AiParseError, parseSubtaskSuggestions } from "./parse";
import { buildBreakdownUserPrompt, SUBTASK_SYSTEM_PROMPT } from "./prompts";
import { extractEmptyContentFallback, extractMessageContent } from "./response";
import {
  AI_PROVIDER_LABEL,
  DEFAULT_OPENAI_MODEL,
  getApiKey,
  getOpenRouterCandidates,
  OPENAI_BASE_URL,
  OPENROUTER_BASE_URL,
} from "./providers";
import type {
  AiProviderId,
  AiSettings,
  BreakdownInput,
  BreakdownResult,
  SubtaskSuggestion,
} from "./types";

export const AI_REQUEST_TIMEOUT_MS = 30_000;

export type AiErrorCode =
  | "missing_key"
  | "auth"
  | "rate_limit"
  | "model_unavailable"
  | "timeout"
  | "network"
  | "server"
  | "parse"
  | "empty"
  | "aborted"
  | "unknown";

export class AiError extends Error {
  readonly code: AiErrorCode;
  readonly status?: number;
  /** Number of models tried before this error became final. Above 1 means fallbacks ran. */
  readonly attempts: number;

  constructor(code: AiErrorCode, message: string, status?: number, attempts = 1) {
    super(message);
    this.name = "AiError";
    this.code = code;
    this.status = status;
    this.attempts = attempts;
  }
}

function errorForStatus(provider: AiProviderId, status: number): AiError {
  const name = AI_PROVIDER_LABEL[provider];

  if (status === 401 || status === 403) {
    return new AiError("auth", `The ${name} API key was rejected. Check the key in Settings.`, status);
  }
  if (status === 429) {
    return new AiError(
      "rate_limit",
      `${name} is rate-limiting requests right now. Wait a moment and try again.`,
      status,
    );
  }
  if (status === 400 || status === 404) {
    return new AiError(
      "model_unavailable",
      `${name} could not use the selected model. Choose another model in Settings.`,
      status,
    );
  }
  if (status >= 500) {
    return new AiError("server", `${name} had a temporary problem. Try again in a moment.`, status);
  }

  return new AiError(
    "unknown",
    `${name} could not complete the request. Try again, or choose another model in Settings.`,
    status,
  );
}

interface CompletionRequest {
  provider: AiProviderId;
  model: string;
  apiKey: string;
  input: BreakdownInput;
  /** Combined signal: aborts on the local timeout or when the caller cancels. */
  signal: AbortSignal;
  /** Tells a timeout apart from a caller cancellation once `signal` has aborted. */
  getAbortError: () => AiError | null;
}

async function requestSubtasks({
  provider,
  model,
  apiKey,
  input,
  signal,
  getAbortError,
}: CompletionRequest): Promise<SubtaskSuggestion[]> {
  const providerName = AI_PROVIDER_LABEL[provider];
  const baseUrl = provider === "openrouter" ? OPENROUTER_BASE_URL : OPENAI_BASE_URL;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`,
  };

  if (provider === "openrouter") {
    headers["HTTP-Referer"] =
      typeof window !== "undefined" ? window.location.origin : "https://daily-ledger.local";
    headers["X-Title"] = "Dailo";
  }

  const body: Record<string, unknown> = {
    model,
    messages: [
      { role: "system", content: SUBTASK_SYSTEM_PROMPT },
      { role: "user", content: buildBreakdownUserPrompt(input) },
    ],
    temperature: 0.2,
    stream: false,
  };

  if (provider === "openrouter") {
    // Every free preset can reason; reasoning tokens share max_tokens with the visible
    // answer. Give the answer a larger budget and ask OpenRouter to keep reasoning low
    // and out of the returned message. Both fields are documented on /chat/completions.
    body.max_tokens = 2000;
    body.reasoning = { effort: "low", exclude: true };
  } else {
    // OpenAI reasoning models reject max_tokens; max_completion_tokens works for
    // gpt-4o-mini and reasoning models alike. No OpenRouter-only fields are sent.
    body.max_completion_tokens = 2000;
  }

  let response: Response;

  try {
    response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers,
      signal,
      body: JSON.stringify(body),
    });
  } catch {
    const abortError = getAbortError();
    if (abortError) throw abortError;
    throw new AiError(
      "network",
      `The AI request could not reach ${providerName}. Check your connection and try again.`,
    );
  }

  if (!response.ok) {
    throw errorForStatus(provider, response.status);
  }

  let payload: unknown;

  try {
    payload = (await response.json()) as unknown;
  } catch {
    const abortError = getAbortError();
    if (abortError) throw abortError;
    throw new AiError(
      "parse",
      `${providerName} returned a response that was not valid JSON, so no subtasks were added. Try again, or add subtasks manually.`,
    );
  }

  const content = extractMessageContent(payload);

  if (content && content.trim()) {
    try {
      return parseSubtaskSuggestions(content);
    } catch (error) {
      if (error instanceof AiParseError) {
        throw new AiError(
          "parse",
          `${providerName} returned a response that could not be read as subtasks. Try again, or add subtasks manually.`,
        );
      }
      throw error;
    }
  }

  // Some reasoning models return empty content but still include the JSON in reasoning.
  const rescueText = extractEmptyContentFallback(payload);
  if (rescueText) {
    try {
      return parseSubtaskSuggestions(rescueText);
    } catch (error) {
      if (!(error instanceof AiParseError)) throw error;
    }
  }

  throw new AiError(
    "empty",
    `${providerName} returned an empty response, so no subtasks were added. Try again, or add subtasks manually.`,
  );
}

/** Final wording when the selected model and one or more free fallbacks were all tried. */
const FALLBACK_ERROR_MESSAGES: Partial<Record<AiErrorCode, string>> = {
  rate_limit:
    "OpenRouter rate-limited the request, including the free fallback models. Wait a moment and try again, or choose another model in Settings.",
  model_unavailable:
    "OpenRouter could not use the selected model or any free fallback model. Choose another model in Settings.",
  server:
    "OpenRouter had a temporary problem on the selected model and the free fallback models. Try again in a moment.",
  network:
    "The AI request could not reach OpenRouter on the selected model or the free fallback models. Check your connection and try again.",
  empty:
    "OpenRouter returned an empty response from the selected model and every free fallback model, so no subtasks were added. Try again, or add subtasks manually.",
};

/** Combines the request timeout with a caller signal, using AbortSignal.any when present. */
function combineAbortSignals(timeoutSignal: AbortSignal, callerSignal: AbortSignal): AbortSignal {
  if (typeof AbortSignal.any === "function") {
    return AbortSignal.any([timeoutSignal, callerSignal]);
  }

  const controller = new AbortController();
  const abort = () => controller.abort();

  if (timeoutSignal.aborted || callerSignal.aborted) {
    controller.abort();
    return controller.signal;
  }

  timeoutSignal.addEventListener("abort", abort, { once: true });
  callerSignal.addEventListener("abort", abort, { once: true });
  return controller.signal;
}

export interface BreakdownOptions {
  /** Aborting cancels the in-flight request, for example when the editor closes. */
  signal?: AbortSignal;
}

/**
 * Shared adapter for OpenAI-compatible chat completions.
 * OpenRouter falls back through the remaining free presets only for fallback-eligible errors.
 */
export async function breakdownTask(
  input: BreakdownInput,
  settings: AiSettings,
  options: BreakdownOptions = {},
): Promise<BreakdownResult> {
  const provider = settings.provider;
  const apiKey = getApiKey(settings, provider).trim();

  if (!apiKey) {
    throw new AiError("missing_key", "Add your API key in Settings to use AI.");
  }

  const title = input.title.trim();
  if (!title) {
    throw new AiError("unknown", "Add a task title before breaking it down.");
  }

  const candidates =
    provider === "openrouter"
      ? getOpenRouterCandidates(settings.openrouterModel)
      : [settings.openaiModel.trim() || DEFAULT_OPENAI_MODEL];
  const primaryModel = candidates[0];

  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), AI_REQUEST_TIMEOUT_MS);
  const callerSignal = options.signal;
  const signal = callerSignal
    ? combineAbortSignals(timeoutController.signal, callerSignal)
    : timeoutController.signal;

  const getAbortError = (): AiError | null => {
    if (callerSignal?.aborted) {
      return new AiError("aborted", "The AI request was cancelled.");
    }
    if (timeoutController.signal.aborted) {
      return new AiError(
        "timeout",
        "The AI request took too long. Check your connection and try again.",
      );
    }
    return null;
  };

  let lastError: AiError | null = null;
  let attempts = 0;

  try {
    for (const model of candidates) {
      const abortError = getAbortError();
      if (abortError) throw abortError;

      attempts += 1;

      try {
        const suggestions = await requestSubtasks({
          provider,
          model,
          apiKey,
          input: { title, notes: input.notes ?? "" },
          signal,
          getAbortError,
        });

        return {
          suggestions,
          provider,
          model,
          usedFallback: model !== primaryModel,
        };
      } catch (error) {
        const aiError =
          error instanceof AiError
            ? error
            : new AiError("unknown", "The AI request failed. Try again, or add subtasks manually.");

        lastError = aiError;

        // Stop unless this is an OpenRouter error another free model might fix.
        if (!isFallbackEligible(aiError, provider)) {
          break;
        }
      }
    }

    if (!lastError) {
      throw new AiError("unknown", "The AI request failed. Try again, or add subtasks manually.");
    }

    // Report the last underlying error, and say so when fallback models were also tried.
    const finalMessage =
      attempts > 1 && isFallbackEligible(lastError, provider)
        ? (FALLBACK_ERROR_MESSAGES[lastError.code] ?? lastError.message)
        : lastError.message;

    throw new AiError(lastError.code, finalMessage, lastError.status, attempts);
  } finally {
    clearTimeout(timeoutId);
  }
}
