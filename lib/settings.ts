import {
  DEFAULT_AI_SETTINGS,
  DEFAULT_OPENAI_MODEL,
  DEFAULT_OPENROUTER_MODEL,
} from "./ai/providers";
import type { AiProviderId, AiSettings } from "./ai/types";
import { readLocalJson, writeLocalJson } from "./storage/localStore";

export const SETTINGS_STORAGE_KEY = "dtm.settings.v1";

function cleanString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * Defensive read for stored AI settings.
 * API keys stay in this browser and are only read when the user runs an AI action.
 */
export function normalizeSettings(value: unknown): AiSettings {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { ...DEFAULT_AI_SETTINGS };
  }

  const record = value as Record<string, unknown>;
  const provider: AiProviderId = record.provider === "openai" ? "openai" : "openrouter";

  return {
    provider,
    openrouterApiKey: cleanString(record.openrouterApiKey),
    openaiApiKey: cleanString(record.openaiApiKey),
    openrouterModel: cleanString(record.openrouterModel) || DEFAULT_OPENROUTER_MODEL,
    openaiModel: cleanString(record.openaiModel) || DEFAULT_OPENAI_MODEL,
  };
}

export function loadSettings(): AiSettings {
  return normalizeSettings(readLocalJson(SETTINGS_STORAGE_KEY));
}

export function persistSettings(settings: AiSettings): boolean {
  return writeLocalJson(SETTINGS_STORAGE_KEY, normalizeSettings(settings));
}
