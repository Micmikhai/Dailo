"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  AI_PROVIDER_LABEL,
  DEFAULT_OPENAI_MODEL,
  DEFAULT_OPENROUTER_MODEL,
  OPENROUTER_FREE_MODELS,
} from "@/lib/ai/providers";
import type { AiProviderId, AiSettings } from "@/lib/ai/types";
import { CloseIcon } from "./icons";

interface SettingsModalProps {
  settings: AiSettings;
  onClose: () => void;
  onSave: (settings: AiSettings) => boolean;
  onClearKey: (provider: AiProviderId) => boolean;
}

interface KeyFieldProps {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  helper: string;
  canClear: boolean;
  onChange: (value: string) => void;
  onClear: () => void;
}

function KeyField({
  id,
  label,
  value,
  placeholder,
  helper,
  canClear,
  onChange,
  onClear,
}: KeyFieldProps) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-[13px] font-medium text-ink">
          {label}
        </label>
        {canClear && (
          <button type="button" className="text-link text-[12px]" onClick={onClear}>
            Clear key
          </button>
        )}
      </div>
      <input
        id={id}
        type="password"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        className="field mt-2"
      />
      <p className="mt-1.5 text-[12px] leading-relaxed text-ink-muted">{helper}</p>
    </div>
  );
}

export function SettingsModal({ settings, onClose, onSave, onClearKey }: SettingsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [provider, setProvider] = useState<AiProviderId>(settings.provider);
  const [openrouterKey, setOpenrouterKey] = useState(settings.openrouterApiKey);
  const [openaiKey, setOpenaiKey] = useState(settings.openaiApiKey);
  const [openrouterModel, setOpenrouterModel] = useState(settings.openrouterModel);
  const [openaiModel, setOpenaiModel] = useState(settings.openaiModel);
  const [openrouterPreset, setOpenrouterPreset] = useState(() =>
    OPENROUTER_FREE_MODELS.some((preset) => preset.id === settings.openrouterModel)
      ? settings.openrouterModel
      : "custom",
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!dialog.open) {
      dialog.showModal();
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
      if (dialog.open) dialog.close();
    };
  }, []);

  function handlePresetChange(value: string) {
    setOpenrouterPreset(value);
    if (value !== "custom") {
      setOpenrouterModel(value);
    }
  }

  function handleOpenRouterModelChange(value: string) {
    setOpenrouterModel(value);
    const matchingPreset = OPENROUTER_FREE_MODELS.find(
      (preset) => preset.id === value.trim(),
    );
    setOpenrouterPreset(matchingPreset ? matchingPreset.id : "custom");
  }

  function handleClearKey(providerId: AiProviderId) {
    setError(null);

    if (!onClearKey(providerId)) {
      setError(
        "The key could not be cleared in this browser. Check that site storage is available, then try again.",
      );
      return;
    }

    if (providerId === "openrouter") {
      setOpenrouterKey("");
    } else {
      setOpenaiKey("");
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const cleanOpenRouterModel = openrouterModel.trim();
    const cleanOpenAiModel = openaiModel.trim();

    if (provider === "openrouter" && !cleanOpenRouterModel) {
      setError("Choose an OpenRouter model or enter a model id.");
      return;
    }

    if (provider === "openai" && !cleanOpenAiModel) {
      setError("Enter an OpenAI model id.");
      return;
    }

    const nextSettings: AiSettings = {
      provider,
      openrouterApiKey: openrouterKey.trim(),
      openaiApiKey: openaiKey.trim(),
      openrouterModel: cleanOpenRouterModel || DEFAULT_OPENROUTER_MODEL,
      openaiModel: cleanOpenAiModel || DEFAULT_OPENAI_MODEL,
    };

    if (!onSave(nextSettings)) {
      setError(
        "Settings could not be saved in this browser. Check that site storage is available, then try again.",
      );
      return;
    }

    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className="settings-dialog"
      aria-labelledby="settings-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[min(88vh,48rem)] flex-col">
        <header className="flex items-start justify-between gap-4 border-b border-rule px-5 py-5 sm:px-7">
          <div>
            <h2
              id="settings-title"
              className="font-display text-[21px] font-semibold tracking-[-0.02em] text-ink"
            >
              Settings
            </h2>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">
              Connect an AI provider to break tasks into subtasks.
            </p>
          </div>
          <button
            type="button"
            className="icon-btn -mt-1 -mr-1"
            aria-label="Close settings"
            title="Close settings"
            onClick={onClose}
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </header>

        <form
          id="settings-form"
          onSubmit={handleSubmit}
          noValidate
          className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7"
        >
          <p className="rounded-lg border-l-[3px] border-cobalt bg-cobalt-soft/70 px-3.5 py-3 text-[12px] leading-relaxed text-ink">
            Keys stay in this browser. An API key is sent only to the provider you select, and
            only when you run an AI action.
          </p>

          <fieldset className="mt-5">
            <legend className="text-[13px] font-semibold text-ink">Provider</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {(["openrouter", "openai"] as const).map((providerId) => (
                <label
                  key={providerId}
                  className={`flex cursor-pointer items-start gap-2.5 rounded-xl border px-3.5 py-3 text-[13px] transition-colors ${
                    provider === providerId
                      ? "border-cobalt bg-cobalt-soft/70 ring-1 ring-cobalt/25"
                      : "border-rule bg-sheet hover:border-rule-strong"
                  }`}
                >
                  <input
                    type="radio"
                    name="provider"
                    value={providerId}
                    checked={provider === providerId}
                    onChange={() => setProvider(providerId)}
                    className="mt-0.5 accent-cobalt"
                  />
                  <span>
                    <span className="block font-medium text-ink">
                      {AI_PROVIDER_LABEL[providerId]}
                    </span>
                    <span className="mt-0.5 block text-[12px] leading-relaxed text-ink-muted">
                      {providerId === "openrouter"
                        ? "Free presets with automatic fallback."
                        : "Your OpenAI model. No free fallback."}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="mt-6 border-t border-dotted border-rule-strong pt-5">
            <KeyField
              id="openrouter-key"
              label="OpenRouter API key"
              value={openrouterKey}
              onChange={setOpenrouterKey}
              placeholder="sk-or-v1-..."
              helper="Stored in this browser and sent only to openrouter.ai."
              canClear={openrouterKey !== "" || settings.openrouterApiKey !== ""}
              onClear={() => handleClearKey("openrouter")}
            />

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="openrouter-preset" className="field-label">
                  Free model preset
                </label>
                <select
                  id="openrouter-preset"
                  value={openrouterPreset}
                  onChange={(event) => handlePresetChange(event.target.value)}
                  className="field"
                >
                  {OPENROUTER_FREE_MODELS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.label}
                    </option>
                  ))}
                  <option value="custom">Custom model id</option>
                </select>
              </div>

              <div>
                <label htmlFor="openrouter-model" className="field-label">
                  Model id
                </label>
                <input
                  id="openrouter-model"
                  type="text"
                  value={openrouterModel}
                  onChange={(event) => handleOpenRouterModelChange(event.target.value)}
                  placeholder="provider/model:free"
                  autoComplete="off"
                  spellCheck={false}
                  className="field text-[13px]"
                />
              </div>
            </div>

            <p className="mt-2 text-[12px] leading-relaxed text-ink-muted">
              Presets are free OpenRouter models (ids ending in :free), checked against
              OpenRouter&apos;s public model list. If the selected model fails or is rate-limited,
              the other free presets are tried in order.
            </p>
          </div>

          <div className="mt-6 border-t border-dotted border-rule-strong pt-5">
            <KeyField
              id="openai-key"
              label="OpenAI API key"
              value={openaiKey}
              onChange={setOpenaiKey}
              placeholder="sk-..."
              helper="Stored in this browser and sent only to api.openai.com."
              canClear={openaiKey !== "" || settings.openaiApiKey !== ""}
              onClear={() => handleClearKey("openai")}
            />

            <div className="mt-4 max-w-sm">
              <label htmlFor="openai-model" className="field-label">
                Model
              </label>
              <input
                id="openai-model"
                type="text"
                value={openaiModel}
                onChange={(event) => setOpenaiModel(event.target.value)}
                placeholder={DEFAULT_OPENAI_MODEL}
                autoComplete="off"
                spellCheck={false}
                className="field text-[13px]"
              />
              <p className="mt-1.5 text-[12px] leading-relaxed text-ink-muted">
                No automatic fallback. If this model is unavailable, enter another model id.
              </p>
            </div>
          </div>
        </form>

        <footer className="border-t border-rule px-5 py-4 sm:px-7">
          {error && (
            <p
              role="alert"
              className="mb-3 rounded-lg border-l-[3px] border-danger bg-danger-soft/70 px-3 py-2 text-[13px] leading-relaxed text-ink"
            >
              {error}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[12px] text-ink-muted">
              Active provider:{" "}
              <span className="font-medium text-ink">{AI_PROVIDER_LABEL[provider]}</span>
            </p>
            <div className="flex items-center gap-2">
              <button type="button" className="btn btn-quiet" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" form="settings-form" className="btn btn-primary">
                Save settings
              </button>
            </div>
          </div>
        </footer>
      </div>
    </dialog>
  );
}
