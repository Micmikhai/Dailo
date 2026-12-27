const DAY_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** Formats a Date as a local calendar day key (YYYY-MM-DD). */
export function toDayKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Parses a day key at local noon so daylight-saving changes cannot shift the date. */
export function parseDayKey(dayKey: string): Date | null {
  const match = DAY_KEY_PATTERN.exec(dayKey);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day, 12, 0, 0, 0);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

export function isValidDayKey(value: string): boolean {
  return parseDayKey(value) !== null;
}

export function todayKey(): string {
  return toDayKey(new Date());
}

export function addDays(dayKey: string, amount: number): string {
  const date = parseDayKey(dayKey);
  if (!date) return dayKey;

  date.setDate(date.getDate() + amount);
  return toDayKey(date);
}

/** Example: "Sunday, 27 December". Built by hand so punctuation is the same in every browser. */
export function formatLongDate(dayKey: string): string {
  const date = parseDayKey(dayKey);
  if (!date) return dayKey;

  return `${WEEKDAYS[date.getDay()]}, ${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

/** Example: "27 December 2026". */
export function formatDateWithYear(dayKey: string): string {
  const date = parseDayKey(dayKey);
  if (!date) return dayKey;

  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** A short, plain-language label for the side column. */
export function describeDay(dayKey: string, referenceDayKey: string): string {
  if (dayKey === referenceDayKey) return "Today";
  if (dayKey === addDays(referenceDayKey, 1)) return "Tomorrow";
  if (dayKey === addDays(referenceDayKey, -1)) return "Yesterday";
  return dayKey > referenceDayKey ? "A day ahead" : "A day in the past";
}
