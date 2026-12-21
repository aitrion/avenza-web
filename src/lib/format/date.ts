const TIME_ZONE = "Asia/Kolkata";

/** "16 December 2026" in Indian time. Accepts an RFC 3339 timestamp; returns "" when invalid. */
export function formatLongDate(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: TIME_ZONE,
  }).format(date);
}

/** "Wednesday, 16 December" in Indian time (dashboard heroes). */
export function formatToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: TIME_ZONE,
  }).format(now);
}

/** "Good morning" / "Good afternoon" / "Good evening" in Indian time. */
export function greeting(now: Date = new Date()): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-IN", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: TIME_ZONE,
    }).format(now),
  );
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/** First word of a name, for greetings. */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? "";
}

/* -------------------------------------------------------------------------- */
/* Calendar dates ("YYYY-MM-DD", as the API sends validity dates).            */
/* -------------------------------------------------------------------------- */

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 86_400_000;

function isoDateToUtc(value: string): number | null {
  const match = ISO_DATE.exec(value);
  if (!match) return null;
  const time = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(time) ? null : time;
}

function utcToIsoDate(time: number): string {
  return new Date(time).toISOString().slice(0, 10);
}

/** Today's date in India as "YYYY-MM-DD" (the validity calendar is Indian). */
export function todayIsoDate(now: Date = new Date()): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: TIME_ZONE,
  }).format(now);
}

/** "2026-12-21" + 30 → "2027-01-20". Returns the input unchanged when it is not a date. */
export function addDaysToIsoDate(value: string, days: number): string {
  const time = isoDateToUtc(value);
  return time === null ? value : utcToIsoDate(time + days * DAY_MS);
}

/** Whole days from `from` to `to` (negative when `to` is earlier); null if either is invalid. */
export function daysBetween(from: string, to: string): number | null {
  const start = isoDateToUtc(from);
  const end = isoDateToUtc(to);
  if (start === null || end === null) return null;
  return Math.round((end - start) / DAY_MS);
}

/** "21 Dec 2026" for "2026-12-21"; "" when invalid. Timezone-free: a date is a date. */
export function formatIsoDate(value: string): string {
  const time = isoDateToUtc(value);
  if (time === null) return "";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(time);
}

/** "21 Dec 2026, 4:05 pm" in Indian time for an RFC 3339 timestamp; "" when invalid. */
export function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  }).format(date);
}

/** "21 Dec 2026" in Indian time for an RFC 3339 timestamp; "" when invalid. */
export function formatShortDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: TIME_ZONE,
  }).format(date);
}

/** "just now", "5 min ago", "3 h ago", "2 days ago", then the date. */
export function formatRelativeTime(value: string, now: Date = new Date()): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const seconds = Math.round((now.getTime() - date.getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return formatShortDate(value);
}

/* -------------------------------------------------------------------------- */
/* Date range presets for lists (bills).                                      */
/* -------------------------------------------------------------------------- */

export const DATE_RANGE_PRESETS = ["all", "today", "yesterday", "week", "month", "custom"] as const;
export type DateRangePreset = (typeof DATE_RANGE_PRESETS)[number];

export const DATE_RANGE_LABELS: Record<DateRangePreset, string> = {
  all: "All dates",
  today: "Today",
  yesterday: "Yesterday",
  week: "This week",
  month: "This month",
  custom: "Custom range",
};

/**
 * The `from`/`to` dates ("YYYY-MM-DD", inclusive, Indian calendar) for a preset.
 * Weeks start on Monday. "custom" passes the given dates through; "all" has none.
 */
export function dateRangeForPreset(
  preset: DateRangePreset,
  custom: { from: string; to: string } = { from: "", to: "" },
  now: Date = new Date(),
): { from: string; to: string } {
  const today = todayIsoDate(now);
  switch (preset) {
    case "today":
      return { from: today, to: today };
    case "yesterday": {
      const yesterday = addDaysToIsoDate(today, -1);
      return { from: yesterday, to: yesterday };
    }
    case "week": {
      const time = isoDateToUtc(today) ?? 0;
      const weekday = (new Date(time).getUTCDay() + 6) % 7; // Monday = 0
      return { from: addDaysToIsoDate(today, -weekday), to: today };
    }
    case "month":
      return { from: `${today.slice(0, 8)}01`, to: today };
    case "custom":
      return { from: custom.from, to: custom.to };
    default:
      return { from: "", to: "" };
  }
}

/** Formats a "YYYY-MM-DD" with custom parts ("Mon", "21 Dec"); "" when invalid. Timezone-free. */
export function formatIsoDateWith(value: string, options: Intl.DateTimeFormatOptions): string {
  const time = isoDateToUtc(value);
  if (time === null) return "";
  return new Intl.DateTimeFormat("en-IN", { ...options, timeZone: "UTC" }).format(time);
}

/** "Dec 2026" for "2026-12"; the input unchanged when it is not a month. */
export function formatIsoMonth(value: string, options: { long?: boolean } = {}): string {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return value;
  return new Intl.DateTimeFormat("en-IN", {
    month: options.long ? "long" : "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1));
}

/** True for a real calendar date written "YYYY-MM-DD" (rejects 2026-02-30). */
export function isIsoDate(value: string): boolean {
  const time = isoDateToUtc(value);
  return time !== null && utcToIsoDate(time) === value;
}

/**
 * Last calendar month in India, as inclusive "YYYY-MM-DD" dates: on 21 Dec 2026
 * that is 2026-11-01 to 2026-11-30.
 */
export function lastMonthRange(now: Date = new Date()): { from: string; to: string } {
  const firstOfThisMonth = `${todayIsoDate(now).slice(0, 8)}01`;
  const to = addDaysToIsoDate(firstOfThisMonth, -1);
  return { from: `${to.slice(0, 8)}01`, to };
}
