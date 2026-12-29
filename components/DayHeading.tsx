import { formatLongDate } from "@/lib/dates";
import { ChevronLeftIcon, ChevronRightIcon } from "./icons";
import { WeekStrip } from "./WeekStrip";

interface DayHeadingProps {
  selectedDate: string;
  today: string;
  onSelectDate: (date: string) => void;
  onPrevious: () => void;
  onNext: () => void;
  onToday: () => void;
}

/** "28 December" from the shared long-date formatter, without the weekday. */
function formatDayAndMonth(dayKey: string): string {
  const match = /^[^,]+, (.+)$/.exec(formatLongDate(dayKey));
  return match ? match[1] : formatLongDate(dayKey);
}

export function DayHeading({
  selectedDate,
  today,
  onSelectDate,
  onPrevious,
  onNext,
  onToday,
}: DayHeadingProps) {
  const dayAndMonth = formatDayAndMonth(selectedDate);
  const title = selectedDate === today ? `Today, ${dayAndMonth}` : dayAndMonth;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1
          id="day-heading"
          className="m-0 min-w-0 text-[28px] leading-tight font-extrabold text-ink sm:text-[40px]"
        >
          {title}
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="icon-btn icon-btn-bordered"
            aria-label="Previous day"
            title="Previous day"
            onClick={onPrevious}
          >
            <ChevronLeftIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn-bordered"
            aria-label="Next day"
            title="Next day"
            onClick={onNext}
          >
            <ChevronRightIcon className="h-4 w-4" />
          </button>

          <div>
            <label htmlFor="day-picker" className="sr-only">
              Choose a date
            </label>
            <input
              id="day-picker"
              type="date"
              value={selectedDate}
              onChange={(event) => {
                if (event.target.value) onSelectDate(event.target.value);
              }}
              className="field w-[9.75rem] cursor-pointer tabular-nums"
            />
          </div>

          {selectedDate !== today && (
            <button type="button" className="btn btn-secondary" onClick={onToday}>
              Go to today
            </button>
          )}
        </div>
      </div>

      <WeekStrip selectedDate={selectedDate} onSelectDate={onSelectDate} />
    </>
  );
}
