import type { Task } from "./types";

export interface DaySummary {
  total: number;
  done: number;
  estimatedMinutes: number;
}

export function taskEstimatedMinutes(task: Task): number {
  return task.subtasks.reduce(
    (total, subtask) => total + Math.max(0, subtask.estimateMinutes ?? 0),
    0,
  );
}

export function summarizeTasks(tasks: Task[]): DaySummary {
  return tasks.reduce<DaySummary>(
    (summary, task) => ({
      total: summary.total + 1,
      done: summary.done + (task.done ? 1 : 0),
      estimatedMinutes: summary.estimatedMinutes + taskEstimatedMinutes(task),
    }),
    { total: 0, done: 0, estimatedMinutes: 0 },
  );
}
