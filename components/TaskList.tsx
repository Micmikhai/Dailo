"use client";

import { useState, type DragEvent } from "react";
import type { AiSettings } from "@/lib/ai/types";
import type { Task } from "@/lib/tasks/types";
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

  if (visibleTasks.length === 0) {
    return showEmptyState ? <EmptyState onAddTask={onStartAdd} /> : null;
  }

  return (
    <ul
      aria-label="Tasks for the selected day"
      className="divide-y divide-dotted divide-rule-strong"
    >
      {visibleTasks.map((task, index) => (
        <TaskItem
          key={task.id}
          task={task}
          index={index}
          visibleTasks={visibleTasks}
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
  );
}
