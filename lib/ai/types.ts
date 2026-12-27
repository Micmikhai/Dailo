export type AiProviderId = "openrouter" | "openai";

export interface AiSettings {
  provider: AiProviderId;
  openrouterApiKey: string;
  openaiApiKey: string;
  openrouterModel: string;
  openaiModel: string;
}

export interface BreakdownInput {
  title: string;
  notes?: string;
}

export interface SubtaskSuggestion {
  title: string;
  estimateMinutes: number | null;
}

export interface BreakdownResult {
  suggestions: SubtaskSuggestion[];
  provider: AiProviderId;
  model: string;
  usedFallback: boolean;
}

export interface OpenRouterPreset {
  id: string;
  label: string;
}
