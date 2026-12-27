export type Priority = "low" | "medium" | "high";

export interface Subtask {
  id: string;
  title: string;
  estimateMinutes: number | null;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  /** Local calendar day in YYYY-MM-DD form. Never a UTC timestamp. */
  date: string;
  priority: Priority;
  done: boolean;
  notes: string;
  /** Manual position used after priority when sorting a day. */
  order: number;
  subtasks: Subtask[];
}

export const PRIORITIES: readonly Priority[] = ["high", "medium", "low"];

export const PRIORITY_LABEL: Record<Priority, string> = {
  high: "High",
  medium: "Medium",
  low: "Low",
};

export function isPriority(value: unknown): value is Priority {
  return value === "low" || value === "medium" || value === "high";
}
