"use client";

import { useEffect, useRef, useState } from "react";
import { AiError, breakdownTask, type AiErrorCode } from "@/lib/ai/client";
import type { AiSettings, SubtaskSuggestion } from "@/lib/ai/types";
import { createId } from "@/lib/ids";
import { CloseIcon, SparkleIcon } from "./icons";

interface AiBreakdownProps {
  taskId: string;
  title: string;
  notes: string;
  settings: AiSettings;
  /** Returns false when the suggestions could not be saved. */
  onAccept: (suggestions: SubtaskSuggestion[]) => boolean;
  onOpenSettings: () => void;
}

interface PreviewSuggestion {
  id: string;
  title: string;
  estimateText: string;
}

interface DisplayError {
  code: AiErrorCode;
  message: string;
}

const MAX_ESTIMATE_MINUTES = 1440;

export function AiBreakdown({
  taskId,
  title,
  notes,
  settings,
  onAccept,
  onOpenSettings,
}: AiBreakdownProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [preview, setPreview] = useState<PreviewSuggestion[]>([]);
  const [resultMeta, setResultMeta] = useState<{ model: string; usedFallback: boolean } | null>(
    null,
  );
  const [error, setError] = useState<DisplayError | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const inFlightRef = useRef<AbortController | null>(null);

  // Closing the editor unmounts this section, so cancel any request still in flight.
  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
      inFlightRef.current?.abort();
    };
  }, []);

  const headingId = `ai-heading-${taskId}`;
  const showSettingsLink =
    error !== null &&
    (error.code === "missing_key" || error.code === "auth" || error.code === "model_unavailable");

  async function handleRun() {
    // Only one request can run at a time, but cancel an earlier one defensively.
    inFlightRef.current?.abort();
    const controller = new AbortController();
    inFlightRef.current = controller;

    setError(null);
    setPreviewError(null);
    setIsLoading(true);

    try {
      const result = await breakdownTask({ title, notes }, settings, {
        signal: controller.signal,
      });

      if (!isMountedRef.current || controller.signal.aborted) return;

      setPreview(
        result.suggestions.map((suggestion) => ({
          id: createId(),
          title: suggestion.title,
          estimateText:
            suggestion.estimateMinutes === null ? "" : String(suggestion.estimateMinutes),
        })),
      );
      setResultMeta({ model: result.model, usedFallback: result.usedFallback });
      setIsPreviewing(true);
    } catch (caught) {
      // Ignore results that arrive after unmount or after this request was cancelled.
      if (!isMountedRef.current || controller.signal.aborted) return;
      if (caught instanceof AiError && caught.code === "aborted") return;

      if (caught instanceof AiError) {
        setError({ code: caught.code, message: caught.message });
      } else {
        setError({
          code: "unknown",
          message: "The AI request failed. Try again, or add subtasks manually.",
        });
      }
    } finally {
      if (inFlightRef.current === controller) {
        inFlightRef.current = null;
        if (isMountedRef.current) setIsLoading(false);
      }
    }
  }

  function updatePreview(
    id: string,
    field: "title" | "estimateText",
    value: string,
  ) {
    setPreview((items) =>
      items.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    );
    if (previewError) setPreviewError(null);
  }

  function removePreview(id: string) {
    setPreview((items) => items.filter((item) => item.id !== id));
    if (previewError) setPreviewError(null);
  }

  function handleCancelPreview() {
    setIsPreviewing(false);
    setPreview([]);
    setResultMeta(null);
    setPreviewError(null);
  }

  function handleAccept() {
    if (preview.length === 0) {
      setPreviewError("There are no subtasks to add.");
      return;
    }

    const accepted: SubtaskSuggestion[] = [];

    for (const item of preview) {
      const cleanTitle = item.title.replace(/\s+/g, " ").trim();
      if (!cleanTitle) {
        setPreviewError("Give every subtask a title, or remove it before accepting.");
        return;
      }

      let estimateMinutes: number | null = null;
      const rawEstimate = item.estimateText.trim();

      if (rawEstimate) {
        const parsed = Number(rawEstimate);
        if (!Number.isFinite(parsed) || parsed < 0) {
          setPreviewError("Enter minutes as a whole number, or leave it blank.");
          return;
        }
        estimateMinutes = Math.min(MAX_ESTIMATE_MINUTES, Math.round(parsed));
      }

      accepted.push({ title: cleanTitle, estimateMinutes });
    }

    const saved = onAccept(accepted);
    if (!saved) {
      setPreviewError(
        "These subtasks could not be saved in this browser. Your list was not changed.",
      );
      return;
    }

    setIsPreviewing(false);
    setPreview([]);
    setResultMeta(null);
    setPreviewError(null);
    setError(null);
  }

  return (
    <section aria-labelledby={headingId} aria-busy={isLoading}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-[54ch]">
          <h3
            id={headingId}
            className="font-display text-[15px] font-semibold tracking-[-0.015em] text-ink"
          >
            AI subtasks
          </h3>
          <p className="mt-1 text-[12px] leading-relaxed text-ink-muted">
            Draft a few concrete steps from this task&apos;s title and notes. You can edit the
            suggestions before adding them.
          </p>
        </div>

        {!isPreviewing && (
          <button
            type="button"
            className="btn btn-secondary h-9 min-h-9 text-[13px]"
            onClick={handleRun}
            disabled={isLoading}
          >
            {isLoading ? (
              <span
                aria-hidden="true"
                className="h-3.5 w-3.5 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin"
              />
            ) : (
              <SparkleIcon className="h-3.5 w-3.5" />
            )}
            {isLoading ? "Breaking down..." : "Break down with AI"}
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 rounded-lg border-l-[3px] border-danger bg-danger-soft/70 px-3.5 py-2.5"
        >
          <p className="text-[13px] leading-relaxed text-ink">{error.message}</p>
          {showSettingsLink && (
            <button type="button" className="text-link mt-1 text-[13px]" onClick={onOpenSettings}>
              Open settings
            </button>
          )}
        </div>
      )}

      {isPreviewing && (
        <div className="mt-4 rounded-xl border border-dashed border-marigold-deep/40 bg-marigold-soft/70 p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h4 className="font-display text-[14px] font-semibold tracking-[-0.01em] text-ink">
              Suggested subtasks
            </h4>
            {resultMeta && (
              <p className="text-[11px] text-ink-muted">
                Suggested by {resultMeta.model}
                {resultMeta.usedFallback ? " (free fallback)" : ""}
              </p>
            )}
          </div>
          <p className="mt-1 text-[12px] leading-relaxed text-ink-muted">
            Edit or remove anything that does not fit. Nothing is added until you accept.
          </p>

          <ul
            aria-label="Suggested subtasks"
            className="mt-3 border-t border-dashed border-marigold-deep/30"
          >
            {preview.map((item, index) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center gap-2 border-b border-dashed border-marigold-deep/30 py-2.5 last:border-b-0"
              >
                <input
                  type="text"
                  value={item.title}
                  onChange={(event) => updatePreview(item.id, "title", event.target.value)}
                  maxLength={160}
                  aria-label={`Suggested subtask ${index + 1} title`}
                  className="field field-sm min-w-[12rem] flex-1"
                />
                <input
                  type="number"
                  value={item.estimateText}
                  onChange={(event) =>
                    updatePreview(item.id, "estimateText", event.target.value)
                  }
                  min={0}
                  max={MAX_ESTIMATE_MINUTES}
                  step={5}
                  inputMode="numeric"
                  placeholder="Min"
                  aria-label={`Suggested subtask ${index + 1} estimated minutes`}
                  className="field field-sm w-[4.8rem] shrink-0 tabular-nums"
                />
                <button
                  type="button"
                  className="icon-btn h-8 w-8 shrink-0"
                  aria-label={`Remove suggested subtask ${index + 1}`}
                  title="Remove suggestion"
                  onClick={() => removePreview(item.id)}
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>

          {preview.length === 0 && (
            <p className="mt-3 text-[13px] leading-relaxed text-ink-muted">
              All suggestions were removed. Cancel to go back and run the breakdown again.
            </p>
          )}

          {previewError && (
            <p role="alert" className="mt-2 text-[13px] text-danger">
              {previewError}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn btn-primary h-9 min-h-9 text-[13px]"
              onClick={handleAccept}
              disabled={preview.length === 0}
            >
              Accept subtasks
            </button>
            <button
              type="button"
              className="btn btn-quiet h-9 min-h-9 text-[13px]"
              onClick={handleCancelPreview}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
