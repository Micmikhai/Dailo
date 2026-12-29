"use client";

import { useState, type DragEvent } from "react";
import type { AiSettings } from "@/lib/ai/types";
import { formatMinutes } from "@/lib/format";
import { taskEstimatedMinutes } from "@/lib/tasks/summary";
import type { Task } from "@/lib/tasks/types";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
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
  const notes = task.notes.trim();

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
      data-priority={task.priority}
      className={isDragging ? "opacity-50" : undefined}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <article
        className={`flex flex-col gap-[14px] rounded-2xl border bg-sheet p-5 transition-colors ${
          isDropTarget ? "border-cobalt bg-surface" : "border-rule"
        }`}
      >
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            aria-label="Drag to reorder"
            title="Drag to reorder within the same priority"
            draggable={!isEditing}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            className={`icon-btn icon-btn-bordered ${
              isEditing
                ? "cursor-default text-ink-disabled"
                : "cursor-grab active:cursor-grabbing"
            }`}
          >
            <GripIcon className="h-4 w-4" />
          </button>

          {/* 44px hit area around the 24px box; negative margins keep the visual layout unchanged. */}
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
            className="group -m-[10px] flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[10px]"
          >
            <span
              aria-hidden="true"
              className={`flex h-6 w-6 items-center justify-center rounded-md border-2 transition-colors ${
                task.done
                  ? "border-cobalt bg-cobalt text-white"
                  : "border-ink-disabled bg-white text-transparent group-hover:border-cobalt"
              }`}
            >
              <CheckIcon className="h-3.5 w-3.5" />
            </span>
          </button>

          <h3 className="m-0 min-w-0 flex-1 text-[22px] leading-snug font-bold sm:text-[24px]">
            <button
              type="button"
              onClick={handleToggleEditing}
              aria-expanded={isEditing}
              aria-controls={isEditing ? editorId : undefined}
              className={`max-w-full cursor-pointer text-left break-words transition-colors hover:text-cobalt-deep ${
                task.done
                  ? "text-ink-muted line-through decoration-2"
                  : "text-ink"
              }`}
            >
              {task.title}
            </button>
          </h3>

          {estimateMinutes > 0 && (
            <b className="shrink-0 text-base leading-snug tabular-nums">
              {formatMinutes(estimateMinutes)}
            </b>
          )}

          <div className="flex basis-full justify-end gap-2 sm:basis-auto">
            <button
              type="button"
              className="icon-btn icon-btn-bordered"
              aria-label={`Move "${task.title}" up`}
              title={canMoveUp ? "Move up" : "Only tasks with the same priority can be reordered"}
              disabled={!canMoveUp}
              onClick={handleMoveUp}
            >
              <ArrowUpIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="icon-btn icon-btn-bordered"
              aria-label={`Move "${task.title}" down`}
              title={canMoveDown ? "Move down" : "Only tasks with the same priority can be reordered"}
              disabled={!canMoveDown}
              onClick={handleMoveDown}
            >
              <ArrowDownIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="btn btn-secondary px-3"
              onClick={handleToggleEditing}
              aria-expanded={isEditing}
              aria-controls={isEditing ? editorId : undefined}
            >
              {isEditing ? "Close" : "Edit"}
            </button>
          </div>
        </div>

        {notes && !isEditing && (
          <p className="m-0 line-clamp-2 max-w-[70ch] text-base leading-snug text-ink-muted">
            {notes}
          </p>
        )}

        {subtaskCount > 0 && (
          <>
            <div
              aria-hidden="true"
              className="grid gap-[6px]"
              style={{ gridTemplateColumns: `repeat(${subtaskCount}, minmax(0, 1fr))` }}
            >
              {task.subtasks.map((subtask) => (
                <span
                  key={subtask.id}
                  className={`h-2 rounded-[4px] ${subtask.done ? "bg-cobalt" : "bg-rule"}`}
                />
              ))}
            </div>
            <span className="text-[14px] leading-snug text-ink">
              {doneSubtaskCount} of {subtaskCount}{" "}
              {subtaskCount === 1 ? "subtask" : "subtasks"} done
            </span>
          </>
        )}

        {isEditing && (
          <div
            id={editorId}
            className="-mx-5 -mb-5 rounded-b-[15px] border-t border-dashed border-dashed-line bg-surface px-5 pt-5 pb-5"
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
      </article>
    </li>
  );
}
