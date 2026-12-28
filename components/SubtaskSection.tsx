"use client";

import { useRef, useState, type FormEvent } from "react";
import type { SubtaskDraft, SubtaskUpdate } from "@/hooks/useTasks";
import { formatMinutes } from "@/lib/format";
import { taskEstimatedMinutes } from "@/lib/tasks/summary";
import type { Task } from "@/lib/tasks/types";
import { SubtaskRow } from "./SubtaskRow";

interface SubtaskSectionProps {
  task: Task;
  /** Each handler returns false when the browser storage save failed. */
  onAddSubtask: (draft: SubtaskDraft) => boolean;
  onUpdateSubtask: (subtaskId: string, update: SubtaskUpdate) => boolean;
  onToggleSubtask: (subtaskId: string) => boolean;
  onRemoveSubtask: (subtaskId: string) => boolean;
}

export function SubtaskSection({
  task,
  onAddSubtask,
  onUpdateSubtask,
  onToggleSubtask,
  onRemoveSubtask,
}: SubtaskSectionProps) {
  const [newTitle, setNewTitle] = useState("");
  const [newMinutes, setNewMinutes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  const doneCount = task.subtasks.filter((subtask) => subtask.done).length;
  const totalEstimate = taskEstimatedMinutes(task);
  const headingId = `subtasks-heading-${task.id}`;

  function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const title = newTitle.trim();
    if (!title) {
      setError("Add a title for the subtask.");
      titleInputRef.current?.focus();
      return;
    }

    let estimateMinutes: number | null = null;
    const rawMinutes = newMinutes.trim();
    if (rawMinutes) {
      const parsed = Number(rawMinutes);
      if (!Number.isFinite(parsed) || parsed < 0) {
        setError("Enter minutes as a whole number, or leave it blank.");
        return;
      }
      estimateMinutes = Math.min(1440, Math.round(parsed));
    }

    if (!onAddSubtask({ title, estimateMinutes })) {
      // Keep the typed values so the subtask can be retried once storage works.
      setError(
        "This subtask could not be saved in this browser. Check that site storage is available, then try again.",
      );
      return;
    }

    setNewTitle("");
    setNewMinutes("");
    setError(null);
    titleInputRef.current?.focus();
  }

  return (
    <section aria-labelledby={headingId}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3
          id={headingId}
          className="font-display text-[15px] font-semibold tracking-[-0.015em] text-ink"
        >
          Subtasks
        </h3>
        <p className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5 text-[12px] tabular-nums text-ink-muted">
          <span>
            {task.subtasks.length === 0
              ? "None yet"
              : `${doneCount} of ${task.subtasks.length} done`}
          </span>
          <span>
            Estimated total:{" "}
            <span className="font-medium text-ink">{formatMinutes(totalEstimate)}</span>
          </span>
        </p>
      </div>

      {task.subtasks.length === 0 ? (
        <p className="mt-2 text-[13px] leading-relaxed text-ink-muted">
          No subtasks yet. Add one below, or use AI to draft a few.
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-dotted divide-rule-strong border-t border-dotted border-rule-strong">
          {task.subtasks.map((subtask, index) => (
            <SubtaskRow
              key={subtask.id}
              subtask={subtask}
              index={index}
              onToggle={() => onToggleSubtask(subtask.id)}
              onUpdate={(update) => onUpdateSubtask(subtask.id, update)}
              onRemove={() => onRemoveSubtask(subtask.id)}
            />
          ))}
        </ul>
      )}

      <form
        onSubmit={handleAdd}
        noValidate
        aria-label="Add subtask"
        className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_6rem_auto]"
      >
        <div>
          <label htmlFor={`new-subtask-title-${task.id}`} className="sr-only">
            New subtask title
          </label>
          <input
            ref={titleInputRef}
            id={`new-subtask-title-${task.id}`}
            type="text"
            value={newTitle}
            onChange={(event) => {
              setNewTitle(event.target.value);
              if (error) setError(null);
            }}
            maxLength={160}
            placeholder="Add a subtask"
            className="field field-sm"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `new-subtask-error-${task.id}` : undefined}
          />
        </div>

        <div>
          <label htmlFor={`new-subtask-minutes-${task.id}`} className="sr-only">
            Estimated minutes
          </label>
          <input
            id={`new-subtask-minutes-${task.id}`}
            type="number"
            value={newMinutes}
            onChange={(event) => {
              setNewMinutes(event.target.value);
              if (error) setError(null);
            }}
            min={0}
            max={1440}
            step={5}
            inputMode="numeric"
            placeholder="Minutes"
            className="field field-sm tabular-nums"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `new-subtask-error-${task.id}` : undefined}
          />
        </div>

        <button
          type="submit"
          className="btn btn-secondary h-9 min-h-9 px-3.5 text-[13px]"
        >
          Add subtask
        </button>
      </form>

      {error && (
        <p
          id={`new-subtask-error-${task.id}`}
          role="alert"
          className="mt-2 text-[13px] text-danger"
        >
          {error}
        </p>
      )}
    </section>
  );
}
