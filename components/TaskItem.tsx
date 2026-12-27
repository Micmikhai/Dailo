"use client";

import { useState, type DragEvent } from "react";
import type { AiSettings } from "@/lib/ai/types";
import { formatMinutes } from "@/lib/format";
import { taskEstimatedMinutes } from "@/lib/tasks/summary";
import { PRIORITY_LABEL, type Priority, type Task } from "@/lib/tasks/types";
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  GripIcon,
} from "./icons";
import { TaskEditor } from "./TaskEditor";
import type { TaskActions } from "./taskActions";

interface TaskItemProps {
  task: Task;
  index: number;
  visibleTasks: Task[];
  settings: AiSettings;
  actions: TaskActions;
  isDragging: boolean;
  isDropTarget: boolean;
  onDragStart: (event: DragEvent<HTMLElement>) => void;
  onDragEnd: () => void;
  onDragOver: (event: DragEvent<HTMLLIElement>) => void;
  onDrop: (event: DragEvent<HTMLLIElement>) => void;
  onSaved: () => void;
  onDeleted: () => void;
  onSubtasksAdded: () => void;
  onOpenSettings: () => void;
}

const PRIORITY_DOT_CLASS: Record<Priority, string> = {
  high: "bg-sage",
  medium: "bg-sage/50",
  low: "border border-ink-faint bg-transparent",
};

export function TaskItem({
  task,
  index,
  visibleTasks,
  settings,
  actions,
  isDragging,
  isDropTarget,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
  onSaved,
  onDeleted,
  onSubtasksAdded,
  onOpenSettings,
}: TaskItemProps) {
  const [isEditing, setIsEditing] = useState(false);

  const previousTask = visibleTasks[index - 1];
  const nextTask = visibleTasks[index + 1];
  const canMoveUp = previousTask !== undefined && previousTask.priority === task.priority;
  const canMoveDown = nextTask !== undefined && nextTask.priority === task.priority;

  const estimateMinutes = taskEstimatedMinutes(task);
  const subtaskCount = task.subtasks.length;
  const doneSubtaskCount = task.subtasks.filter((subtask) => subtask.done).length;
  const editorId = `task-editor-${task.id}`;

  function handleMoveUp() {
    if (previousTask) {
      actions.reorderTasks(task.date, task.id, previousTask.id);
    }
  }

  function handleMoveDown() {
    if (nextTask) {
      actions.reorderTasks(task.date, task.id, nextTask.id);
    }
  }

  function handleToggleEditing() {
    setIsEditing((value) => !value);
  }

  return (
    <li
      className={`border-b border-rule ${
        isDragging ? "opacity-45" : ""
      } ${isDropTarget ? "bg-sage-soft/70" : ""}`}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <div className="flex items-start gap-2.5 py-4 transition-colors hover:bg-surface/50 sm:gap-3 sm:py-[1.05rem]">
        <span
          aria-hidden="true"
          draggable={!isEditing}
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
          title="Drag to reorder within the same priority"
          className={`mt-[3px] hidden shrink-0 select-none text-ink-faint sm:inline-flex ${
            isEditing ? "opacity-30" : "cursor-grab active:cursor-grabbing"
          }`}
        >
          <GripIcon className="h-4 w-4" />
        </span>

        <button
          type="button"
          role="checkbox"
          aria-checked={task.done}
          aria-label={
            task.done
              ? `Mark "${task.title}" as not done`
              : `Mark "${task.title}" as done`
          }
          onClick={() => actions.toggleTaskDone(task.id)}
          className={`mt-[1px] flex h-[18px] w-[18px] shrink-0 cursor-pointer items-center justify-center rounded-[2px] border transition-colors ${
            task.done
              ? "border-sage bg-sage text-paper"
              : "border-rule-strong bg-paper text-transparent hover:border-sage"
          }`}
        >
          <CheckIcon className="h-3 w-3" />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
            <button
              type="button"
              onClick={handleToggleEditing}
              aria-expanded={isEditing}
              aria-controls={isEditing ? editorId : undefined}
              className={`max-w-full cursor-pointer text-left text-[15px] leading-snug font-medium tracking-[-0.005em] transition-colors hover:text-sage-deep ${
                task.done
                  ? "text-ink-muted line-through decoration-ink-faint/70"
                  : "text-ink"
              }`}
            >
              {task.title}
            </button>

            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                className="icon-btn h-7 w-7"
                aria-label={`Move "${task.title}" up`}
                title={canMoveUp ? "Move up" : "Only tasks with the same priority can be reordered"}
                disabled={!canMoveUp}
                onClick={handleMoveUp}
              >
                <ChevronUpIcon className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                className="icon-btn h-7 w-7"
                aria-label={`Move "${task.title}" down`}
                title={
                  canMoveDown ? "Move down" : "Only tasks with the same priority can be reordered"
                }
                disabled={!canMoveDown}
                onClick={handleMoveDown}
              >
                <ChevronDownIcon className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                className="btn btn-quiet h-7 min-h-7 px-2 text-[12px]"
                onClick={handleToggleEditing}
                aria-expanded={isEditing}
                aria-controls={isEditing ? editorId : undefined}
              >
                {isEditing ? "Close" : "Edit"}
              </button>
            </div>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={`inline-block h-[6px] w-[6px] rounded-full ${PRIORITY_DOT_CLASS[task.priority]}`}
              />
              <span className="sr-only">Priority: </span>
              {PRIORITY_LABEL[task.priority]}
            </span>

            {estimateMinutes > 0 && (
              <>
                <span aria-hidden="true" className="text-rule-strong">
                  /
                </span>
                <span className="tabular-nums">{formatMinutes(estimateMinutes)}</span>
              </>
            )}

            {subtaskCount > 0 && (
              <>
                <span aria-hidden="true" className="text-rule-strong">
                  /
                </span>
                <span className="tabular-nums">
                  {doneSubtaskCount} of {subtaskCount} subtasks done
                </span>
              </>
            )}
          </div>

          {task.notes.trim() && !isEditing && (
            <p className="mt-1.5 line-clamp-2 max-w-[64ch] text-[13px] leading-relaxed text-ink-muted">
              {task.notes.trim()}
            </p>
          )}
        </div>
      </div>

      {isEditing && (
        <div
          id={editorId}
          className="border-t border-rule bg-surface px-4 pt-5 pb-5 sm:pr-5 sm:pl-14"
        >
          <TaskEditor
            task={task}
            settings={settings}
            actions={actions}
            onClose={() => setIsEditing(false)}
            onSaved={onSaved}
            onDeleted={onDeleted}
            onSubtasksAdded={onSubtasksAdded}
            onOpenSettings={onOpenSettings}
          />
        </div>
      )}
    </li>
  );
}
