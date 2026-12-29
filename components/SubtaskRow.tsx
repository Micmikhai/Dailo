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
    <li className="flex items-start gap-2 py-2.5">
      {/* 44px hit area around the 20px box; margins keep the box where it was and avoid the title input. */}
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
        className="group -mt-[3px] -mr-2 -mb-3 -ml-3 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[10px]"
      >
        <span
          aria-hidden="true"
          className={`flex h-5 w-5 items-center justify-center rounded-md border-2 transition-colors ${
            subtask.done
              ? "border-cobalt bg-cobalt text-white"
              : "border-ink-disabled bg-white text-transparent group-hover:border-cobalt"
          }`}
        >
          <CheckIcon className="h-3 w-3" />
        </span>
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
            subtask.done ? "text-ink-muted line-through decoration-ink-disabled" : "text-ink"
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
          <span className="text-[12px] text-ink-muted">min</span>
        </span>
      </div>

      <button
        type="button"
        className="icon-btn -mt-2 -mr-2 shrink-0"
        aria-label={`Remove subtask "${subtask.title}"`}
        title="Remove subtask"
        onClick={onRemove}
      >
        <CloseIcon className="h-3.5 w-3.5" />
      </button>
    </li>
  );
}
