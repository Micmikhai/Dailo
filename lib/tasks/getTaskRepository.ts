import { LocalStorageTaskRepository } from "./localStorageRepository";
import type { TaskRepository } from "./repository";

let repository: TaskRepository | null = null;

/**
 * Single place where the app chooses its task storage.
 * Phase 2: replace this line with a Supabase TaskRepository. Hooks and components stay unchanged.
 */
export function getTaskRepository(): TaskRepository {
  if (!repository) {
    repository = new LocalStorageTaskRepository();
  }

  return repository;
}
