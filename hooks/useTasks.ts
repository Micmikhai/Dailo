"use client";

import { useSyncExternalStore } from "react";
import { isValidDayKey } from "@/lib/dates";
import { createId } from "@/lib/ids";
import { getTaskRepository } from "@/lib/tasks/getTaskRepository";
import { nextOrderForDay, reorderTasksForDay } from "@/lib/tasks/ordering";
import type { Priority, Subtask, Task } from "@/lib/tasks/types";

export interface NewTaskInput {
  title: string;
  date: string;
  priority: Priority;
  notes: string;
}

export type TaskUpdate = Partial<Pick<Task, "title" | "date" | "priority" | "notes">>;

export type SubtaskUpdate = Partial<Pick<Subtask, "title" | "estimateMinutes">>;

export interface SubtaskDraft {
  title: string;
  estimateMinutes: number | null;
}

export interface UseTasksResult {
  tasks: Task[];
  isLoading: boolean;
  storageError: string | null;
  addTask: (input: NewTaskInput) => boolean;
  updateTask: (taskId: string, update: TaskUpdate) => boolean;
  toggleTaskDone: (taskId: string) => boolean;
  deleteTask: (taskId: string) => boolean;
  addSubtasks: (taskId: string, drafts: SubtaskDraft[]) => boolean;
  updateSubtask: (taskId: string, subtaskId: string, update: SubtaskUpdate) => boolean;
  toggleSubtask: (taskId: string, subtaskId: string) => boolean;
  removeSubtask: (taskId: string, subtaskId: string) => boolean;
  reorderTasks: (date: string, activeId: string, overId: string) => boolean;
}

interface TaskState {
  tasks: Task[];
  isLoading: boolean;
  storageError: string | null;
}

const LOAD_ERROR = "Tasks could not be loaded from this browser. Reload the page to try again.";
const SAVE_ERROR =
  "Tasks could not be saved in this browser. Check that site storage is available, then try again.";

const SERVER_STATE: TaskState = {
  tasks: [],
  isLoading: true,
  storageError: null,
};

/**
 * Small external store around the TaskRepository.
 * LocalStorage only exists in the browser, so the server snapshot is a loading state.
 * useSyncExternalStore swaps to the browser snapshot after hydration with no effect loop.
 */
let clientState: TaskState | null = null;
const listeners = new Set<() => void>();

function loadClientState(): TaskState {
  try {
    return {
      tasks: getTaskRepository().getAll(),
      isLoading: false,
      storageError: null,
    };
  } catch {
    return { tasks: [], isLoading: false, storageError: LOAD_ERROR };
  }
}

function getSnapshot(): TaskState {
  if (typeof window === "undefined") return SERVER_STATE;
  if (clientState === null) {
    clientState = loadClientState();
  }
  return clientState;
}

function getServerSnapshot(): TaskState {
  return SERVER_STATE;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emit(nextState: TaskState): void {
  clientState = nextState;
  for (const listener of listeners) {
    listener();
  }
}

/**
 * Shared commit helper for every mutation (create, update, delete, reorder, subtask edits).
 * The next list only becomes current state after the repository saves it. If saving fails,
 * the previously persisted tasks stay current and the error is surfaced; the next
 * successful save clears that error. Returns false when the change was not saved.
 */
function updateTasks(updater: (tasks: Task[]) => Task[]): boolean {
  const current = getSnapshot();
  const nextTasks = updater(current.tasks);
  if (nextTasks === current.tasks) return true;

  try {
    getTaskRepository().saveAll(nextTasks);
  } catch {
    emit({ tasks: current.tasks, isLoading: false, storageError: SAVE_ERROR });
    return false;
  }

  emit({ tasks: nextTasks, isLoading: false, storageError: null });
  return true;
}

export function addTask(input: NewTaskInput): boolean {
  const id = createId();

  return updateTasks((previous) => {
    const nextOrder = previous.reduce((max, task) => Math.max(max, task.order), -1) + 1;
    const task: Task = {
      id,
      title: input.title.trim(),
      date: input.date,
      priority: input.priority,
      done: false,
      notes: input.notes.trim(),
      order: nextOrder,
      subtasks: [],
    };
    return [...previous, task];
  });
}

export function updateTask(taskId: string, update: TaskUpdate): boolean {
  return updateTasks((previous) => {
    const existing = previous.find((task) => task.id === taskId);
    if (!existing) return previous;

    const nextTitle = update.title !== undefined ? update.title.trim() : existing.title;
    const nextDate = update.date !== undefined ? update.date : existing.date;
    if (!nextTitle || !isValidDayKey(nextDate)) return previous;

    // Moving to another day appends the task after that day's existing tasks, so it lands
    // at the end of its priority group there. The source day's tasks keep their order.
    const nextOrder =
      nextDate !== existing.date
        ? nextOrderForDay(previous, nextDate, existing.id)
        : existing.order;

    return previous.map((task) =>
      task.id === taskId
        ? {
            ...task,
            ...update,
            title: nextTitle,
            date: nextDate,
            order: nextOrder,
            notes: update.notes !== undefined ? update.notes.trim() : task.notes,
          }
        : task,
    );
  });
}

export function toggleTaskDone(taskId: string): boolean {
  return updateTasks((previous) =>
    previous.map((task) => (task.id === taskId ? { ...task, done: !task.done } : task)),
  );
}

export function deleteTask(taskId: string): boolean {
  return updateTasks((previous) => previous.filter((task) => task.id !== taskId));
}

export function addSubtasks(taskId: string, drafts: SubtaskDraft[]): boolean {
  const newSubtasks: Subtask[] = drafts
    .map((draft) => ({
      id: createId(),
      title: draft.title.trim(),
      estimateMinutes:
        draft.estimateMinutes === null
          ? null
          : Math.max(0, Math.round(draft.estimateMinutes)),
      done: false,
    }))
    .filter((subtask) => subtask.title.length > 0);

  if (newSubtasks.length === 0) return true;

  return updateTasks((previous) =>
    previous.map((task) =>
      task.id === taskId ? { ...task, subtasks: [...task.subtasks, ...newSubtasks] } : task,
    ),
  );
}

export function updateSubtask(
  taskId: string,
  subtaskId: string,
  update: SubtaskUpdate,
): boolean {
  return updateTasks((previous) =>
    previous.map((task) => {
      if (task.id !== taskId) return task;

      return {
        ...task,
        subtasks: task.subtasks.map((subtask) => {
          if (subtask.id !== subtaskId) return subtask;

          const nextTitle = update.title !== undefined ? update.title.trim() : subtask.title;
          if (!nextTitle) return subtask;

          const nextEstimate =
            update.estimateMinutes !== undefined
              ? update.estimateMinutes === null
                ? null
                : Math.max(0, Math.round(update.estimateMinutes))
              : subtask.estimateMinutes;

          return { ...subtask, title: nextTitle, estimateMinutes: nextEstimate };
        }),
      };
    }),
  );
}

export function toggleSubtask(taskId: string, subtaskId: string): boolean {
  return updateTasks((previous) =>
    previous.map((task) =>
      task.id === taskId
        ? {
            ...task,
            subtasks: task.subtasks.map((subtask) =>
              subtask.id === subtaskId ? { ...subtask, done: !subtask.done } : subtask,
            ),
          }
        : task,
    ),
  );
}

export function removeSubtask(taskId: string, subtaskId: string): boolean {
  return updateTasks((previous) =>
    previous.map((task) =>
      task.id === taskId
        ? { ...task, subtasks: task.subtasks.filter((subtask) => subtask.id !== subtaskId) }
        : task,
    ),
  );
}

export function reorderTasks(date: string, activeId: string, overId: string): boolean {
  return updateTasks(
    (previous) => reorderTasksForDay(previous, date, activeId, overId) ?? previous,
  );
}

export function useTasks(): UseTasksResult {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  return {
    tasks: state.tasks,
    isLoading: state.isLoading,
    storageError: state.storageError,
    addTask,
    updateTask,
    toggleTaskDone,
    deleteTask,
    addSubtasks,
    updateSubtask,
    toggleSubtask,
    removeSubtask,
    reorderTasks,
  };
}
