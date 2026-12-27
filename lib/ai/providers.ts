import type { AiProviderId, AiSettings, OpenRouterPreset } from "./types";

export const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
export const OPENAI_BASE_URL = "https://api.openai.com/v1";

/**
 * Presets verified against https://openrouter.ai/api/v1/models on 27 December 2026.
 * Every preset id ends in ":free". Users can still enter another model id in Settings.
 */
export const OPENROUTER_FREE_MODELS: readonly OpenRouterPreset[] = [
  { id: "z-ai/glm-5.3:free", label: "GLM 5.3 (free)" },
  { id: "google/gemma-4-31b-it:free", label: "Gemma 4 31B (free)" },
  { id: "nvidia/nemotron-3.5-lightning:free", label: "Nemotron 3.5 Lightning (free)" },
  { id: "prime-intellect/intellect-4:free", label: "INTELLECT-4 (free)" },
];

export const DEFAULT_OPENROUTER_MODEL = OPENROUTER_FREE_MODELS[0].id;
export const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";

export const AI_PROVIDER_LABEL: Record<AiProviderId, string> = {
  openrouter: "OpenRouter",
  openai: "OpenAI",
};

export const DEFAULT_AI_SETTINGS: AiSettings = {
  provider: "openrouter",
  openrouterApiKey: "",
  openaiApiKey: "",
  openrouterModel: DEFAULT_OPENROUTER_MODEL,
  openaiModel: DEFAULT_OPENAI_MODEL,
};

export function getApiKey(settings: AiSettings, provider: AiProviderId): string {
  return provider === "openrouter" ? settings.openrouterApiKey : settings.openaiApiKey;
}

/**
 * OpenRouter tries the selected model first, then the remaining free presets in order.
 * A custom model id is tried first, followed by every preset.
 */
export function getOpenRouterCandidates(selectedModel: string): string[] {
  const primary = selectedModel.trim() || DEFAULT_OPENROUTER_MODEL;
  const candidates = [primary];

  for (const preset of OPENROUTER_FREE_MODELS) {
    if (!candidates.includes(preset.id)) {
      candidates.push(preset.id);
    }
  }

  return candidates;
}
