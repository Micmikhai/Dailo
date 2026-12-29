import { addDays, formatLongDate, parseDayKey } from "@/lib/dates";

interface WeekStripProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

const SHORT_WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

/** The Monday-to-Sunday week that contains the selected date. */
function getWeekDays(selectedDate: string) {
  const selected = parseDayKey(selectedDate);
  if (!selected) return [];

  const daysSinceMonday = (selected.getDay() + 6) % 7;
  const monday = addDays(selectedDate, -daysSinceMonday);

  return SHORT_WEEKDAYS.map((weekday, index) => {
    const date = addDays(monday, index);
    const dayNumber = parseDayKey(date)?.getDate() ?? 0;
    return { date, weekday, dayNumber };
  });
}

export function WeekStrip({ selectedDate, onSelectDate }: WeekStripProps) {
  const days = getWeekDays(selectedDate);
  if (days.length === 0) return null;

  return (
    // Full-bleed scroller: cells never drop below 44px, so very narrow phones scroll sideways
    // instead of shrinking the buttons or widening the page.
    <div className="-mx-4 -my-1 overflow-x-auto px-4 py-1 sm:m-0 sm:p-0">
      <nav
        aria-label="Week"
        className="grid w-max min-w-full grid-cols-[repeat(7,minmax(44px,1fr))] gap-1 sm:gap-2"
      >
        {days.map((day) => {
          const isSelected = day.date === selectedDate;

          return (
            <button
              key={day.date}
              type="button"
              aria-label={`${day.weekday} ${day.dayNumber}`}
              aria-current={isSelected ? "date" : undefined}
              title={formatLongDate(day.date)}
              onClick={() => onSelectDate(day.date)}
              className={`flex min-h-[64px] w-full min-w-11 flex-col items-center justify-center rounded-xl border px-0 py-1 text-base leading-tight transition-colors sm:px-1 ${
                isSelected
                  ? "border-cobalt bg-cobalt text-white"
                  : "border-rule bg-sheet text-ink hover:border-cobalt hover:bg-surface"
              }`}
            >
              <span>{day.weekday}</span>
              <b className="text-[20px] leading-tight">{day.dayNumber}</b>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
