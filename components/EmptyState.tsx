import { PlusIcon } from "./icons";

interface EmptyStateProps {
  onAddTask: () => void;
}

export function EmptyState({ onAddTask }: EmptyStateProps) {
  return (
    <div className="px-4 py-10 sm:px-6 sm:py-14">
      <p className="font-display text-[21px] font-semibold tracking-[-0.02em] text-ink">
        Nothing planned for this day.
      </p>
      <p className="mt-2 max-w-[44ch] text-[14px] leading-relaxed text-ink-muted">
        Add a task to start this page of your ledger. You can break it into steps now or later.
      </p>
      <button type="button" className="btn btn-primary mt-5" onClick={onAddTask}>
        <PlusIcon className="h-4 w-4" />
        Add task
      </button>
    </div>
  );
}
