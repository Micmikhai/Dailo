import { formatLongDate } from "@/lib/dates";
import { ChevronLeftIcon, ChevronRightIcon } from "./icons";

interface DayHeadingProps {
  selectedDate: string;
  today: string;
  onSelectDate: (date: string) => void;
  onPrevious: () => void;
  onNext: () => void;
  onToday: () => void;
}

/** Splits "Sunday, 27 December" into the three lines of the calendar leaf. */
function splitLongDate(longDate: string) {
  const match = /^([^,]+), (\d{1,2}) (.+)$/.exec(longDate);
  if (!match) return null;

  return { weekday: match[1], day: match[2], month: match[3] };
}

export function DayHeading({
  selectedDate,
  today,
  onSelectDate,
  onPrevious,
  onNext,
  onToday,
}: DayHeadingProps) {
  const longDate = formatLongDate(selectedDate);
  const parts = splitLongDate(longDate);

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
      <h1 id="day-heading" className="sr-only">
        {longDate}
      </h1>

      <div aria-hidden="true" className="min-w-0 select-none">
        {parts ? (
          <>
            <span className="block text-[0.95rem] leading-none font-medium text-cobalt sm:text-[1.05rem]">
              {parts.weekday}
            </span>
            <span className="mt-1 block font-display text-[clamp(4.5rem,12vw,7.25rem)] leading-[0.82] font-bold tracking-[-0.055em] text-ink">
              {parts.day}
            </span>
            <span className="mt-1.5 block text-[0.95rem] leading-none text-ink-muted sm:text-[1.05rem]">
              {parts.month}
            </span>
          </>
        ) : (
          <span className="block font-display text-[clamp(2.5rem,6vw,4rem)] leading-[0.95] font-semibold tracking-[-0.03em] text-ink">
            {longDate}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:justify-end sm:pb-0.5">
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

        <div className="sm:ml-1">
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
            className="field field-sm w-[9.75rem] tabular-nums"
          />
        </div>

        {selectedDate !== today && (
          <button type="button" className="btn btn-quiet text-[13px]" onClick={onToday}>
            Go to today
          </button>
        )}
      </div>
    </div>
  );
}
