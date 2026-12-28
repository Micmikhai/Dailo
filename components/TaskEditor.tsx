"use client";

import { useRef, useState, type FormEvent } from "react";
import type { AiSettings } from "@/lib/ai/types";
import { isValidDayKey } from "@/lib/dates";
import { PRIORITIES, PRIORITY_LABEL, type Priority, type Task } from "@/lib/tasks/types";
import { AiBreakdown } from "./AiBreakdown";
import { SubtaskSection } from "./SubtaskSection";
import type { TaskActions } from "./taskActions";

interface TaskEditorProps {
  task: Task;
  settings: AiSettings;
  actions: TaskActions;
  onClose: () => void;
  onSaved: () => void;
  onDeleted: () => void;
  onSubtasksAdded: () => void;
  onOpenSettings: () => void;
}

export function TaskEditor({
  task,
  settings,
  actions,
  onClose,
  onSaved,
  onDeleted,
  onSubtasksAdded,
  onOpenSettings,
}: TaskEditorProps) {
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes);
  const [priority, setPriority] = useState<Priority>(task.priority);
  const [date, setDate] = useState(task.date);
  const [formError, setFormError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);

  const fieldId = (name: string) => `${name}-${task.id}`;

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaveError(null);

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setFormError("Add a title before saving.");
      titleRef.current?.focus();
      return;
    }

    if (!isValidDayKey(date)) {
      setFormError("Choose a valid date before saving.");
      dateRef.current?.focus();
      return;
    }

    const saved = actions.updateTask(task.id, {
      title: cleanTitle,
      notes: notes.trim(),
      priority,
      date,
    });

    if (!saved) {
      // Keep the editor open with the draft so nothing typed is lost.
      setSaveError("Changes could not be saved in this browser. Your task was not changed.");
      return;
    }

    onSaved();
    onClose();
  }

  function handleDelete() {
    setDeleteError(null);

    if (!actions.deleteTask(task.id)) {
      setDeleteError("The task could not be deleted in this browser. It is still here.");
      return;
    }

    onDeleted();
    onClose();
  }

  return (
    <div>
      <form onSubmit={handleSave} noValidate aria-label="Edit task">
        <div>
          <label htmlFor={fieldId("task-title")} className="field-label">
            Title
          </label>
          <input
            ref={titleRef}
            id={fieldId("task-title")}
            type="text"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              if (formError) setFormError(null);
            }}
            maxLength={200}
            className="field"
            aria-invalid={formError ? true : undefined}
            aria-describedby={formError ? fieldId("task-form-error") : undefined}
          />
        </div>

        <div className="mt-4">
          <label htmlFor={fieldId("task-notes")} className="field-label">
            Notes <span className="font-normal text-ink-faint">(optional)</span>
          </label>
          <textarea
            id={fieldId("task-notes")}
            rows={3}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            maxLength={2000}
            placeholder="Context, links, or anything useful."
            className="field"
          />
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={fieldId("task-priority")} className="field-label">
              Priority
            </label>
            <select
              id={fieldId("task-priority")}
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
            <label htmlFor={fieldId("task-date")} className="field-label">
              Date
            </label>
            <input
              ref={dateRef}
              id={fieldId("task-date")}
              type="date"
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
                if (formError) setFormError(null);
              }}
              className="field tabular-nums"
              aria-invalid={formError ? true : undefined}
            />
          </div>
        </div>

        {formError && (
          <p id={fieldId("task-form-error")} role="alert" className="mt-3 text-[13px] text-danger">
            {formError}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="submit" className="btn btn-primary h-9 min-h-9 text-[13px]">
            Save changes
          </button>
          <button
            type="button"
            className="btn btn-quiet h-9 min-h-9 text-[13px]"
            onClick={onClose}
          >
            Cancel
          </button>
        </div>
        {saveError && (
          <p role="alert" className="mt-3 text-[13px] leading-relaxed text-danger">
            {saveError}
          </p>
        )}
        <p className="mt-2 text-[12px] leading-relaxed text-ink-muted">
          Task details save with Save changes. Subtask edits save right away.
        </p>
      </form>

      <div className="mt-6 border-t border-dotted border-rule-strong pt-5">
        <SubtaskSection
          task={task}
          onAddSubtask={(draft) => actions.addSubtasks(task.id, [draft])}
          onUpdateSubtask={(subtaskId, update) =>
            actions.updateSubtask(task.id, subtaskId, update)
          }
          onToggleSubtask={(subtaskId) => actions.toggleSubtask(task.id, subtaskId)}
          onRemoveSubtask={(subtaskId) => actions.removeSubtask(task.id, subtaskId)}
        />
      </div>

      <div className="mt-6 border-t border-dotted border-rule-strong pt-5">
        <AiBreakdown
          taskId={task.id}
          title={title}
          notes={notes}
          settings={settings}
          onAccept={(suggestions) => {
            const saved = actions.addSubtasks(task.id, suggestions);
            if (saved) onSubtasksAdded();
            return saved;
          }}
          onOpenSettings={onOpenSettings}
        />
      </div>

      <div className="mt-6 border-t border-dotted border-rule-strong pt-5">
        {!confirmingDelete ? (
          <button
            type="button"
            className="btn btn-danger-quiet h-9 min-h-9 px-2 text-[13px]"
            onClick={() => setConfirmingDelete(true)}
          >
            Delete task
          </button>
        ) : (
          <div>
            <div
              role="group"
              aria-label="Confirm delete task"
              className="flex flex-wrap items-center gap-x-4 gap-y-3"
            >
              <p className="text-[13px] leading-relaxed text-ink">
                Delete this task and its subtasks? This cannot be undone.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  autoFocus
                  className="btn btn-secondary h-9 min-h-9 text-[13px]"
                  onClick={() => {
                    setConfirmingDelete(false);
                    setDeleteError(null);
                  }}
                >
                  Keep task
                </button>
                <button
                  type="button"
                  className="btn btn-danger h-9 min-h-9 text-[13px]"
                  onClick={handleDelete}
                >
                  Delete task
                </button>
              </div>
            </div>
            {deleteError && (
              <p role="alert" className="mt-3 text-[13px] leading-relaxed text-danger">
                {deleteError}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
