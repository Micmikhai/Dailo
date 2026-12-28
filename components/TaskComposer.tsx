"use client";

import { useRef, useState, type FormEvent } from "react";
import type { NewTaskInput } from "@/hooks/useTasks";
import { isValidDayKey } from "@/lib/dates";
import { PRIORITIES, PRIORITY_LABEL, type Priority } from "@/lib/tasks/types";
import { PlusIcon } from "./icons";

interface TaskComposerProps {
  selectedDate: string;
  /** Returns false when the task could not be saved. */
  onAdd: (input: NewTaskInput) => boolean;
  onCancel: () => void;
}

export function TaskComposer({ selectedDate, onAdd, onCancel }: TaskComposerProps) {
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [date, setDate] = useState(selectedDate);
  const [error, setError] = useState<string | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError("Add a title before adding the task.");
      titleRef.current?.focus();
      return;
    }

    if (!isValidDayKey(date)) {
      setError("Choose a valid date before adding the task.");
      return;
    }

    const saved = onAdd({ title: cleanTitle, notes: notes.trim(), priority, date });
    if (!saved) {
      // Keep the form open with the typed values so nothing is lost.
      setError(
        "This task could not be saved in this browser. Check that site storage is available, then try again.",
      );
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label="Add task"
      className="border-b border-dotted border-rule-strong bg-surface px-4 py-5 sm:px-6 sm:py-6"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-display text-[17px] font-semibold tracking-[-0.02em] text-ink">
          Add task
        </h2>
        <button type="button" className="text-link text-[13px]" onClick={onCancel}>
          Cancel
        </button>
      </div>

      <div className="mt-4">
        <label htmlFor="new-task-title" className="field-label">
          Title
        </label>
        <input
          ref={titleRef}
          id="new-task-title"
          autoFocus
          type="text"
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            if (error) setError(null);
          }}
          maxLength={200}
          placeholder="What needs doing?"
          className="field"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "new-task-title-error" : undefined}
        />
        {error && (
          <p id="new-task-title-error" role="alert" className="mt-1.5 text-[13px] text-danger">
            {error}
          </p>
        )}
      </div>

      <div className="mt-4">
        <label htmlFor="new-task-notes" className="field-label">
          Notes <span className="font-normal text-ink-faint">(optional)</span>
        </label>
        <textarea
          id="new-task-notes"
          rows={2}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          maxLength={2000}
          placeholder="Context, links, or anything useful."
          className="field"
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="new-task-priority" className="field-label">
            Priority
          </label>
          <select
            id="new-task-priority"
            value={priority}
            onChange={(event) => setPriority(event.target.value as Priority)}
            className="field"
          >
            {PRIORITIES.map((value) => (
              <option key={value} value={value}>
                {PRIORITY_LABEL[value]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="new-task-date" className="field-label">
            Date
          </label>
          <input
            id="new-task-date"
            type="date"
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              if (error) setError(null);
            }}
            className="field tabular-nums"
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button type="submit" className="btn btn-primary">
          <PlusIcon className="h-4 w-4" />
          Add task
        </button>
        <button type="button" className="btn btn-quiet" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
