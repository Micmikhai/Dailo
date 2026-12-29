import { formatMinutes } from "@/lib/format";
import type { DaySummary } from "@/lib/tasks/summary";

interface DaySummaryBarProps {
  summary: DaySummary;
  onAddTask: () => void;
}

export function DaySummaryBar({ summary, onAddTask }: DaySummaryBarProps) {
  const percent =
    summary.total === 0 ? 0 : Math.round((summary.done / summary.total) * 100);
  const taskWord = summary.total === 1 ? "task" : "tasks";
  // An empty day still exposes the bar, so keep the range valid (max >= 1) instead of max = 0.
  const progressMax = Math.max(1, summary.total);

  return (
    <aside
      aria-label="Day summary"
      className="on-blue flex flex-wrap items-center gap-x-12 gap-y-4 rounded-2xl bg-cobalt px-6 py-5 text-white"
    >
      <div className="min-w-0">
        <span className="block text-base leading-snug">Estimated time</span>
        <strong className="block text-[30px] leading-tight font-bold tabular-nums">
          {formatMinutes(summary.estimatedMinutes)}
        </strong>
      </div>

      <div className="flex min-w-[220px] flex-1 flex-col gap-2">
        <span className="text-base leading-snug">
          {summary.done} of {summary.total} {taskWord} done ({percent}%)
        </span>
        <div
          role="progressbar"
          aria-label="Tasks completed"
          aria-valuemin={0}
          aria-valuemax={progressMax}
          aria-valuenow={summary.done}
          aria-valuetext={`${summary.done} of ${summary.total} ${taskWord} done`}
          className="h-2.5 w-full overflow-hidden rounded-[5px] bg-track"
        >
          <div
            className="h-full rounded-[5px] bg-marigold transition-[width] duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <button type="button" className="btn btn-accent" onClick={onAddTask}>
        + Add task
      </button>
    </aside>
  );
}
