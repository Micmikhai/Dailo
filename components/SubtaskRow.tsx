"use client";

import type { FocusEvent, KeyboardEvent } from "react";
import type { SubtaskUpdate } from "@/hooks/useTasks";
import type { Subtask } from "@/lib/tasks/types";
import { CheckIcon, CloseIcon } from "./icons";

interface SubtaskRowProps {
  subtask: Subtask;
  index: number;
  onToggle: () => void;
  /** Returns false when the browser storage save failed. */
  onUpdate: (update: SubtaskUpdate) => boolean;
  onRemove: () => void;
}

export function SubtaskRow({ subtask, index, onToggle, onUpdate, onRemove }: SubtaskRowProps) {
  const storedEstimate = subtask.estimateMinutes === null ? "" : String(subtask.estimateMinutes);

  function commitTitle(event: FocusEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const title = input.value.replace(/\s+/g, " ").trim();

    if (!title) {
      input.value = subtask.title;
      return;
    }

    input.value = title;
    if (title !== subtask.title && !onUpdate({ title })) {
      input.value = subtask.title;
    }
  }

  function commitEstimate(event: FocusEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const raw = input.value.trim();

    if (!raw) {
      input.value = "";
      if (subtask.estimateMinutes !== null && !onUpdate({ estimateMinutes: null })) {
        input.value = storedEstimate;
      }
      return;
    }

    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed < 0) {
      input.value = storedEstimate;
      return;
    }

    const minutes = Math.min(1440, Math.round(parsed));
    input.value = String(minutes);
    if (minutes !== subtask.estimateMinutes && !onUpdate({ estimateMinutes: minutes })) {
      input.value = storedEstimate;
    }
  }

  function handleTitleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      event.currentTarget.blur();
    } else if (event.key === "Escape") {
      event.currentTarget.value = subtask.title;
      event.currentTarget.blur();
    }
  }

  function handleEstimateKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      event.currentTarget.blur();
    } else if (event.key === "Escape") {
      event.currentTarget.value = storedEstimate;
      event.currentTarget.blur();
    }
  }

  return (
    <li className="flex items-start gap-2 border-b border-rule py-2 last:border-b-0">
      <button
        type="button"
        role="checkbox"
        aria-checked={subtask.done}
        aria-label={
          subtask.done
            ? `Mark subtask "${subtask.title}" as not done`
            : `Mark subtask "${subtask.title}" as done`
        }
        onClick={onToggle}
        className={`mt-[5px] flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-[2px] border transition-colors ${
          subtask.done
            ? "border-sage bg-sage text-paper"
            : "border-rule-strong bg-paper text-transparent hover:border-sage"
        }`}
      >
        <CheckIcon className="h-2.5 w-2.5" />
      </button>

      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1 gap-y-1">
        <input
          type="text"
          key={`${subtask.id}-title`}
          defaultValue={subtask.title}
          onBlur={commitTitle}
          onKeyDown={handleTitleKeyDown}
          maxLength={160}
          aria-label={`Subtask ${index + 1} title`}
          className={`quiet-field min-w-0 flex-1 basis-40 ${
            subtask.done ? "text-ink-muted line-through decoration-ink-faint/70" : "text-ink"
          }`}
        />

        <span className="flex shrink-0 items-center gap-1">
          <input
            type="number"
            key={`${subtask.id}-estimate`}
            defaultValue={storedEstimate}
            onBlur={commitEstimate}
            onKeyDown={handleEstimateKeyDown}
            min={0}
            max={1440}
            step={5}
            inputMode="numeric"
            placeholder="Min"
            aria-label={`Subtask ${index + 1} estimated minutes`}
            className="quiet-field w-[3.4rem] shrink-0 text-right tabular-nums text-ink-muted"
          />
          <span className="text-[11px] text-ink-faint">min</span>
        </span>
      </div>

      <button
        type="button"
        className="icon-btn -mt-0.5 h-7 w-7 shrink-0"
        aria-label={`Remove subtask "${subtask.title}"`}
        title="Remove subtask"
        onClick={onRemove}
      >
        <CloseIcon className="h-3.5 w-3.5" />
      </button>
    </li>
  );
}
