import type { Priority, Task } from "./types";

export const PRIORITY_RANK: Record<Priority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

/**
 * Deterministic task order for a day:
 * 1. priority: high, then medium, then low
 * 2. manual order (ascending)
 * 3. id (ascending) as a stable tie-breaker
 */
export function sortTasksForDay(tasks: Task[], date: string): Task[] {
  return tasks
    .filter((task) => task.date === date)
    .sort(
      (a, b) =>
        PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
        a.order - b.order ||
        a.id.localeCompare(b.id),
    );
}

export function canMoveWithinPriority(visible: Task[], index: number, direction: -1 | 1): boolean {
  const current = visible[index];
  const neighbor = visible[index + direction];
  return Boolean(current && neighbor && current.priority === neighbor.priority);
}

/**
 * Moves a task within its priority group and rewrites the manual order for that day.
 * Dropping across priority groups returns null because priority sorts before manual order.
 */
export function reorderTasksForDay(
  allTasks: Task[],
  date: string,
  activeId: string,
  overId: string,
): Task[] | null {
  if (activeId === overId) return null;

  const visible = sortTasksForDay(allTasks, date);
  const activeIndex = visible.findIndex((task) => task.id === activeId);
  const overIndex = visible.findIndex((task) => task.id === overId);

  if (activeIndex === -1 || overIndex === -1) return null;

  const active = visible[activeIndex];
  const over = visible[overIndex];
  if (active.priority !== over.priority) return null;

  const reordered = visible.filter((task) => task.id !== activeId);
  reordered.splice(overIndex, 0, active);

  const orderById = new Map(reordered.map((task, index) => [task.id, index]));

  return allTasks.map((task) => {
    if (task.date !== date) return task;
    const order = orderById.get(task.id);
    return order === undefined ? task : { ...task, order };
  });
}

/**
 * Order for a task that moved to a different day: one past the highest order already used on
 * the destination day, so it lands at the end of its priority group there. Other days are
 * not considered, so the source day's remaining tasks keep their order.
 */
export function nextOrderForDay(tasks: Task[], date: string, excludeTaskId?: string): number {
  let maxOrder = -1;

  for (const task of tasks) {
    if (task.date !== date || task.id === excludeTaskId) continue;
    if (task.order > maxOrder) maxOrder = task.order;
  }

  return maxOrder + 1;
}
