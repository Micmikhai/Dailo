import { isValidDayKey } from "../dates";
import { readLocalJson, writeLocalJson } from "../storage/localStore";
import type { TaskRepository } from "./repository";
import { isPriority, type Priority, type Subtask, type Task } from "./types";

export const TASKS_STORAGE_KEY = "dtm.tasks.v1";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeEstimate(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null;
  return Math.round(value);
}

function normalizeSubtask(value: unknown): Subtask | null {
  if (!isRecord(value)) return null;

  const id = typeof value.id === "string" ? value.id.trim() : "";
  const title = typeof value.title === "string" ? value.title.trim() : "";
  if (!id || !title) return null;

  return {
    id,
    title,
    estimateMinutes: normalizeEstimate(value.estimateMinutes),
    done: value.done === true,
  };
}

function normalizeTask(value: unknown, fallbackOrder: number): Task | null {
  if (!isRecord(value)) return null;

  const id = typeof value.id === "string" ? value.id.trim() : "";
  const title = typeof value.title === "string" ? value.title.trim() : "";
  const date = typeof value.date === "string" ? value.date : "";

  if (!id || !title || !isValidDayKey(date)) return null;

  const priority: Priority = isPriority(value.priority) ? value.priority : "medium";
  const order =
    typeof value.order === "number" && Number.isFinite(value.order) ? value.order : fallbackOrder;
  const subtasks = Array.isArray(value.subtasks)
    ? value.subtasks
        .map(normalizeSubtask)
        .filter((subtask): subtask is Subtask => subtask !== null)
    : [];

  return {
    id,
    title,
    date,
    priority,
    done: value.done === true,
    notes: typeof value.notes === "string" ? value.notes : "",
    order,
    subtasks,
  };
}

/**
 * Browser LocalStorage implementation.
 * Corrupt, missing, or partially invalid data falls back to an empty list or skips bad rows.
 */
export class LocalStorageTaskRepository implements TaskRepository {
  getAll(): Task[] {
    const parsed = readLocalJson(TASKS_STORAGE_KEY);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .map((value, index) => normalizeTask(value, index))
      .filter((task): task is Task => task !== null);
  }

  saveAll(tasks: Task[]): void {
    if (typeof window === "undefined") {
      throw new Error("Task storage is only available in the browser.");
    }

    if (!writeLocalJson(TASKS_STORAGE_KEY, tasks)) {
      throw new Error("Tasks could not be saved in this browser.");
    }
  }
}
