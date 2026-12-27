import type { SubtaskDraft, SubtaskUpdate, TaskUpdate } from "@/hooks/useTasks";

/**
 * Task operations passed down from DayPlanner, so leaf components stay presentational.
 * Each mutation returns false when the browser storage save failed and the change was
 * rolled back, so callers can skip success notices and keep the user's input.
 */
export interface TaskActions {
  toggleTaskDone: (taskId: string) => boolean;
  updateTask: (taskId: string, update: TaskUpdate) => boolean;
  deleteTask: (taskId: string) => boolean;
  addSubtasks: (taskId: string, drafts: SubtaskDraft[]) => boolean;
  updateSubtask: (taskId: string, subtaskId: string, update: SubtaskUpdate) => boolean;
  toggleSubtask: (taskId: string, subtaskId: string) => boolean;
  removeSubtask: (taskId: string, subtaskId: string) => boolean;
  reorderTasks: (date: string, activeId: string, overId: string) => boolean;
}
