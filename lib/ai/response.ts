/**
 * Pure helpers for reading an OpenAI-compatible chat completions payload.
 * Kept dependency-free so scripts/check-logic.mjs can import them directly.
 */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getAssistantMessage(payload: unknown): Record<string, unknown> | null {
  if (!isRecord(payload)) return null;

  const choices = payload.choices;
  if (!Array.isArray(choices) || choices.length === 0) return null;

  const firstChoice = choices[0];
  if (!isRecord(firstChoice) || !isRecord(firstChoice.message)) return null;

  return firstChoice.message;
}

/** Reads text from a message content value: a string or an array of content parts. */
function readContentText(content: unknown): string | null {
  if (typeof content === "string") {
    return content;
  }

  if (Array.isArray(content)) {
    const text = content
      .map((part) => {
        if (typeof part === "string") return part;
        return isRecord(part) && typeof part.text === "string" ? part.text : "";
      })
      .join("");
    return text || null;
  }

  return null;
}

/** The normal visible reply from `choices[0].message.content`, or null when absent. */
export function extractMessageContent(payload: unknown): string | null {
  const message = getAssistantMessage(payload);
  if (!message) return null;

  return readContentText(message.content);
}

function extractReasoningText(message: Record<string, unknown>): string | null {
  const parts: string[] = [];

  for (const key of ["reasoning", "reasoning_content"]) {
    const value = message[key];
    if (typeof value === "string" && value.trim()) parts.push(value);
  }

  const details = message.reasoning_details;
  if (Array.isArray(details)) {
    for (const detail of details) {
      if (!isRecord(detail)) continue;
      if (typeof detail.text === "string" && detail.text.trim()) {
        parts.push(detail.text);
      } else if (typeof detail.summary === "string" && detail.summary.trim()) {
        parts.push(detail.summary);
      }
    }
  }

  return parts.length > 0 ? parts.join("\n") : null;
}

/**
 * Text to try when `message.content` is empty, such as reasoning fields returned by a
 * reasoning model that spent its whole visible budget thinking. Returns null when normal
 * content exists, so the rescue path only runs for empty replies.
 */
export function extractEmptyContentFallback(payload: unknown): string | null {
  const message = getAssistantMessage(payload);
  if (!message) return null;

  const content = readContentText(message.content);
  if (content && content.trim()) return null;

  return extractReasoningText(message);
}
