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
      className="rounded-2xl bg-cobalt p-5 text-[#f4f8fe] sm:p-6 lg:sticky lg:top-8"
    >
      <span className="inline-block rounded-full bg-marigold px-2.5 py-1 text-[12px] leading-none font-semibold text-ink">
        {describeDay(selectedDate, today)}
      </span>
      <p className="mt-3 font-display text-[22px] leading-tight font-semibold tracking-[-0.02em] text-white">
        {formatDateWithYear(selectedDate)}
      </p>

      <dl className="mt-6 border-t border-white/15 pt-5">
        <div>
          <dt className="text-[12px] font-medium text-[#c6d7ee]">Progress</dt>
          <dd className="mt-2">
            {summary.total === 0 ? (
              <span className="text-[14px] text-[#dbe7f7]">No tasks yet</span>
            ) : (
              <>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-[15px] tabular-nums text-white">
                    {summary.done} of {summary.total} done
                  </span>
                  <span className="font-display text-[17px] font-semibold tabular-nums text-marigold-light">
                    {percent}%
                  </span>
                </div>
                <div
                  className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/20"
                  role="progressbar"
                  aria-label="Tasks completed"
                  aria-valuemin={0}
                  aria-valuemax={summary.total}
                  aria-valuenow={summary.done}
                  aria-valuetext={`${summary.done} of ${summary.total} tasks done`}
                >
                  <div
                    className="h-full rounded-full bg-marigold transition-[width] duration-300"
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </>
            )}
          </dd>
        </div>

        <div className="mt-5">
          <dt className="text-[12px] font-medium text-[#c6d7ee]">Estimated time</dt>
          <dd className="mt-1.5 font-display text-[30px] leading-none font-semibold tracking-[-0.02em] tabular-nums text-white">
            {formatMinutes(summary.estimatedMinutes)}
          </dd>
          <p className="mt-2 text-[12px] leading-relaxed text-[#c6d7ee]">
            From subtask estimates for this day.
          </p>
        </div>

        <div className="mt-5 border-t border-white/15 pt-5">
          <dt className="text-[12px] font-medium text-[#c6d7ee]">How tasks are sorted</dt>
          <dd className="mt-1.5 text-[13px] leading-relaxed text-[#dbe7f7]">
            High priority first, then medium, then low. Within a priority, drag a task or use
            its arrows to set your own order.
          </dd>
        </div>
      </dl>
    </aside>
  );
}
