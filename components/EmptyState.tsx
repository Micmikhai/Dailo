import { PlusIcon } from "./icons";

interface EmptyStateProps {
  onAddTask: () => void;
}

export function EmptyState({ onAddTask }: EmptyStateProps) {
  return (
    <section
      aria-label="Empty day"
      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rule bg-sheet p-5"
    >
      <div className="min-w-0">
        <p className="m-0 text-[20px] leading-snug font-bold text-ink">
          Nothing planned for this day.
        </p>
        <p className="mt-1 max-w-[52ch] text-[15px] leading-relaxed text-ink-muted">
          Add a task to get started. You can break it into steps now or later.
        </p>
      </div>
      <button type="button" className="btn btn-secondary" onClick={onAddTask}>
        <PlusIcon className="h-4 w-4" />
        Add task
      </button>
    </section>
  );
}
