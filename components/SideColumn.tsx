import { describeDay, formatDateWithYear } from "@/lib/dates";
import { formatMinutes } from "@/lib/format";
import type { DaySummary } from "@/lib/tasks/summary";

interface SideColumnProps {
  selectedDate: string;
  today: string;
  summary: DaySummary;
}

export function SideColumn({ selectedDate, today, summary }: SideColumnProps) {
  const percent =
    summary.total === 0 ? 0 : Math.round((summary.done / summary.total) * 100);

  return (
    <aside
      aria-label="Day summary"
      className="border border-rule bg-surface p-5 sm:p-6 lg:sticky lg:top-8"
    >
      <p className="text-[13px] text-ink-muted">Day notes</p>
      <p className="mt-1 text-[17px] font-medium tracking-[-0.01em] text-ink">
        {describeDay(selectedDate, today)}
      </p>
      <p className="mt-0.5 text-[13px] text-ink-muted">{formatDateWithYear(selectedDate)}</p>

      <dl className="mt-6 border-t border-rule pt-5">
        <div>
          <dt className="text-[12px] font-medium text-ink-muted">Progress</dt>
          <dd className="mt-1.5">
            {summary.total === 0 ? (
              <span className="text-[14px] text-ink-muted">No tasks yet</span>
            ) : (
              <>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-[15px] tabular-nums text-ink">
                    {summary.done} of {summary.total} done
                  </span>
                  <span className="text-[12px] tabular-nums text-ink-muted">{percent}%</span>
                </div>
                <div
                  className="mt-2.5 h-[3px] w-full bg-rule"
                  role="progressbar"
                  aria-label="Tasks completed"
                  aria-valuemin={0}
                  aria-valuemax={summary.total}
                  aria-valuenow={summary.done}
                  aria-valuetext={`${summary.done} of ${summary.total} tasks done`}
                >
                  <div className="h-full bg-sage" style={{ width: `${percent}%` }} />
                </div>
              </>
            )}
          </dd>
        </div>

        <div className="mt-5">
          <dt className="text-[12px] font-medium text-ink-muted">Estimated time</dt>
          <dd className="mt-1 text-[15px] tabular-nums text-ink">
            {formatMinutes(summary.estimatedMinutes)}
          </dd>
          <p className="mt-1 text-[12px] leading-relaxed text-ink-muted">
            From subtask estimates for this day.
          </p>
        </div>

        <div className="mt-5 border-t border-rule pt-5">
          <dt className="text-[12px] font-medium text-ink-muted">How tasks are sorted</dt>
          <dd className="mt-1.5 text-[13px] leading-relaxed text-ink-muted">
            High priority first, then medium, then low. Within a priority, drag a task or use
            its arrows to set your own order.
          </dd>
        </div>
      </dl>
    </aside>
  );
}
