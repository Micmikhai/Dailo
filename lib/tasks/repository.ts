import type { Task } from "./types";

/**
 * The only storage contract the UI and hooks know about.
 * Phase 2 can provide a Supabase implementation without touching components.
 */
export interface TaskRepository {
  getAll(): Task[];
  saveAll(tasks: Task[]): void;
}
