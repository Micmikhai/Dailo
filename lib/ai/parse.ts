import type { SubtaskSuggestion } from "./types";

const MAX_SUGGESTIONS = 7;
const MAX_TITLE_LENGTH = 160;
const MAX_ESTIMATE_MINUTES = 24 * 60;

export class AiParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiParseError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stripMarkdownFences(text: string): string {
  return text
    .replace(/```[a-zA-Z0-9_-]*[ \t]*\r?\n?/g, "")
    .replace(/```/g, "");
}

function tryParseJson(text: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false };
  }
}

function isJsonContainer(value: unknown): boolean {
  return Array.isArray(value) || isRecord(value);
}

/** Finds the end of a balanced {...} or [...] block, respecting strings and escapes. */
function findBalancedEnd(text: string, start: number): number {
  const stack: string[] = [];
  let inString = false;
  let escaped = false;

  for (let index = start; index < text.length; index += 1) {
    const character = text[index];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (character === "\\") {
        escaped = true;
      } else if (character === '"') {
        inString = false;
      }
      continue;
    }

    if (character === '"') {
      inString = true;
      continue;
    }

    if (character === "{" || character === "[") {
      stack.push(character);
      continue;
    }

    if (character === "}" || character === "]") {
      const open = stack.pop();
      const matches =
        (character === "}" && open === "{") || (character === "]" && open === "[");
      if (!matches) return -1;
      if (stack.length === 0) return index;
    }
  }

  return -1;
}

/**
 * Strips markdown fences, tries the whole string first, then scans for the first
 * balanced JSON object or array that parses successfully.
 */
export function extractFirstJsonValue(raw: string): unknown | undefined {
  if (typeof raw !== "string") return undefined;

  const cleaned = stripMarkdownFences(raw).trim();
  if (!cleaned) return undefined;

  const direct = tryParseJson(cleaned);
  if (direct.ok && isJsonContainer(direct.value)) {
    return direct.value;
  }

  for (let index = 0; index < cleaned.length; index += 1) {
    const character = cleaned[index];
    if (character !== "{" && character !== "[") continue;

    const end = findBalancedEnd(cleaned, index);
    if (end === -1) continue;

    const attempt = tryParseJson(cleaned.slice(index, end + 1));
    if (attempt.ok && isJsonContainer(attempt.value)) {
      return attempt.value;
    }
  }

  return undefined;
}

function getCandidateList(value: unknown): unknown[] | null {
  if (Array.isArray(value)) return value;
  if (!isRecord(value)) return null;

  for (const key of ["subtasks", "tasks", "items", "steps"]) {
    const candidate = value[key];
    if (Array.isArray(candidate)) return candidate;
  }

  for (const candidate of Object.values(value)) {
    if (Array.isArray(candidate)) return candidate;
  }

  return null;
}

function parseEstimate(value: unknown): number | null {
  let minutes: number | null = null;

  if (typeof value === "number" && Number.isFinite(value)) {
    minutes = value;
  } else if (typeof value === "string") {
    const match = value.trim().match(/^(\d+(?:\.\d+)?)/);
    if (match) minutes = Number(match[1]);
  }

  if (minutes === null || !Number.isFinite(minutes) || minutes < 0) return null;
  return Math.min(MAX_ESTIMATE_MINUTES, Math.round(minutes));
}

function normalizeSuggestion(item: unknown): SubtaskSuggestion | null {
  if (typeof item === "string") {
    const title = item.replace(/\s+/g, " ").trim().slice(0, MAX_TITLE_LENGTH);
    return title ? { title, estimateMinutes: null } : null;
  }

  if (!isRecord(item)) return null;

  const rawTitle = item.title ?? item.name ?? item.task;
  if (typeof rawTitle !== "string") return null;

  const title = rawTitle.replace(/\s+/g, " ").trim().slice(0, MAX_TITLE_LENGTH);
  if (!title) return null;

  const rawEstimate = item.estimateMinutes ?? item.estimate ?? item.minutes ?? null;
  return { title, estimateMinutes: parseEstimate(rawEstimate) };
}

/** Turns model text into a small, safe list of subtask suggestions. Throws AiParseError. */
export function parseSubtaskSuggestions(raw: string): SubtaskSuggestion[] {
  const parsed = extractFirstJsonValue(raw);
  if (parsed === undefined) {
    throw new AiParseError("No JSON object or array found.");
  }

  const list = getCandidateList(parsed);
  if (!list) {
    throw new AiParseError("The JSON did not contain a subtasks array.");
  }

  const suggestions: SubtaskSuggestion[] = [];
  const seenTitles = new Set<string>();

  for (const item of list) {
    const suggestion = normalizeSuggestion(item);
    if (!suggestion) continue;

    const key = suggestion.title.toLowerCase();
    if (seenTitles.has(key)) continue;

    seenTitles.add(key);
    suggestions.push(suggestion);
    if (suggestions.length >= MAX_SUGGESTIONS) break;
  }

  if (suggestions.length === 0) {
    throw new AiParseError("The JSON did not contain any usable subtasks.");
  }

  return suggestions;
}
