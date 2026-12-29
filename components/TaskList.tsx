"use client";

import { useState, type DragEvent } from "react";
import type { AiSettings } from "@/lib/ai/types";
import { PRIORITIES, type Priority, type Task } from "@/lib/tasks/types";
import { EmptyState } from "./EmptyState";
import { TaskItem } from "./TaskItem";
import type { TaskActions } from "./taskActions";

interface TaskListProps {
  visibleTasks: Task[];
  settings: AiSettings;
  actions: TaskActions;
  showEmptyState: boolean;
  onStartAdd: () => void;
  onTaskSaved: () => void;
  onTaskDeleted: () => void;
  onSubtasksAdded: () => void;
  onOpenSettings: () => void;
}

const PRIORITY_GROUP_TITLE: Record<Priority, string> = {
  high: "High priority",
  medium: "Medium priority",
  low: "Low priority",
};

const EMPTY_GROUP_TEXT: Record<Priority, string> = {
  high: "No high priority tasks",
  medium: "No medium priority tasks",
  low: "No low priority tasks",
};

export function TaskList({
  visibleTasks,
  settings,
  actions,
  showEmptyState,
  onStartAdd,
  onTaskSaved,
  onTaskDeleted,
  onSubtasksAdded,
  onOpenSettings,
}: TaskListProps) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);

  const draggedTask = draggedId
    ? (visibleTasks.find((task) => task.id === draggedId) ?? null)
    : null;

  // visibleTasks already arrives in priority -> order -> id order, so each group keeps its order.
  const groups = PRIORITIES.map((priority) => ({
    priority,
    tasks: visibleTasks.filter((task) => task.priority === priority),
  }));

  function resetDrag() {
    setDraggedId(null);
    setDropTargetId(null);
  }

  function handleDragStart(task: Task) {
    return (event: DragEvent<HTMLElement>) => {
      setDraggedId(task.id);
      setDropTargetId(null);
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", task.id);
    };
  }

  function handleDragOver(target: Task) {
    return (event: DragEvent<HTMLLIElement>) => {
      if (
        !draggedTask ||
        draggedTask.id === target.id ||
        draggedTask.priority !== target.priority
      ) {
        return;
      }

      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      if (dropTargetId !== target.id) {
        setDropTargetId(target.id);
      }
    };
  }

  function handleDrop(target: Task) {
    return (event: DragEvent<HTMLLIElement>) => {
      event.preventDefault();

      const activeId = draggedId ?? event.dataTransfer.getData("text/plain");
      const activeTask = visibleTasks.find((task) => task.id === activeId);

      if (
        activeTask &&
        activeTask.id !== target.id &&
        activeTask.priority === target.priority
      ) {
        actions.reorderTasks(target.date, activeTask.id, target.id);
      }

      resetDrag();
    };
  }

  return (
    <>
      {showEmptyState && visibleTasks.length === 0 && <EmptyState onAddTask={onStartAdd} />}

      {groups.map(({ priority, tasks }) => {
        const headingId = `priority-heading-${priority}`;

        return (
          <section key={priority} aria-labelledby={headingId} className="flex flex-col gap-2">
            <h2 id={headingId} className="m-0 text-[15px] leading-snug font-bold text-ink">
              {PRIORITY_GROUP_TITLE[priority]}
            </h2>

            {tasks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-dashed-line px-5 py-[14px] text-ink-muted">
                {EMPTY_GROUP_TEXT[priority]}
              </div>
            ) : (
              <ul
                data-priority={priority}
                aria-label={`${PRIORITY_GROUP_TITLE[priority]} tasks`}
                className="flex flex-col gap-3"
              >
                {tasks.map((task, index) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    index={index}
                    visibleTasks={tasks}
                    settings={settings}
                    actions={actions}
                    isDragging={draggedId === task.id}
                    isDropTarget={dropTargetId === task.id}
                    onDragStart={handleDragStart(task)}
                    onDragEnd={resetDrag}
                    onDragOver={handleDragOver(task)}
                    onDrop={handleDrop(task)}
                    onSaved={onTaskSaved}
                    onDeleted={onTaskDeleted}
                    onSubtasksAdded={onSubtasksAdded}
                    onOpenSettings={onOpenSettings}
                  />
                ))}
              </ul>
            )}
          </section>
        );
      })}

      <p className="m-0 text-[14px] leading-relaxed text-ink-muted">
        Within a priority, drag a task or use its arrows to set your own order.
      </p>
    </>
  );
}
