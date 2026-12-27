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

export function DayHeading({
  selectedDate,
  today,
  onSelectDate,
  onPrevious,
  onNext,
  onToday,
}: DayHeadingProps) {
  return (
    <div>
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

        <div className="ml-1.5">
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
            className="field field-sm w-[9.6rem] tabular-nums"
          />
        </div>

        {selectedDate !== today && (
          <button type="button" className="btn btn-quiet text-[13px]" onClick={onToday}>
            Go to today
          </button>
        )}
      </div>

      <h1
        id="day-heading"
        className="mt-6 font-display text-[clamp(2.9rem,7.2vw,4.9rem)] leading-[0.96] font-normal tracking-[-0.035em] text-ink"
      >
        {formatLongDate(selectedDate)}
      </h1>
    </div>
  );
}
