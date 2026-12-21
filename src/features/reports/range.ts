import { dateRangeForPreset, daysBetween, isIsoDate, lastMonthRange } from "@/lib/format/date";

/*
 * The reports date range: presets in the Indian calendar (Asia/Kolkata), weeks
 * Monday–Sunday, inclusive dates, default this month. Checked here for
 * usability; the API validates again (400 validation_failed on from/to).
 */

export const REPORT_RANGE_PRESETS = [
  "today",
  "yesterday",
  "week",
  "month",
  "last-month",
  "custom",
] as const;
export type ReportRangePreset = (typeof REPORT_RANGE_PRESETS)[number];

export const REPORT_RANGE_LABELS: Record<ReportRangePreset, string> = {
  today: "Today",
  yesterday: "Yesterday",
  week: "This week",
  month: "This month",
  "last-month": "Last month",
  custom: "Custom range",
};

export const DEFAULT_REPORT_RANGE: ReportRangePreset = "month";

/** A range covers at most this many calendar days, both ends included. */
export const MAX_RANGE_DAYS = 366;

export interface DateRange {
  from: string;
  to: string;
}

/** The inclusive dates for a preset; "custom" passes `custom` through. */
export function reportRange(
  preset: ReportRangePreset,
  custom: DateRange = { from: "", to: "" },
  now: Date = new Date(),
): DateRange {
  switch (preset) {
    case "last-month":
      return lastMonthRange(now);
    case "custom":
      return { from: custom.from, to: custom.to };
    default:
      return dateRangeForPreset(preset, custom, now);
  }
}

export type RangeErrors = Partial<Record<keyof DateRange, string>>;

/** Field errors for a range, or null when it can be sent. */
export function validateRange({ from, to }: DateRange): RangeErrors | null {
  const errors: RangeErrors = {};
  if (!isIsoDate(from)) errors.from = "Pick a start date.";
  if (!isIsoDate(to)) errors.to = "Pick an end date.";
  if (!errors.from && !errors.to) {
    const days = daysBetween(from, to) ?? 0;
    if (days < 0) errors.to = "The end date must be on or after the start date.";
    else if (days + 1 > MAX_RANGE_DAYS) {
      errors.to = `Pick a range of at most ${MAX_RANGE_DAYS} days.`;
    }
  }
  return errors.from || errors.to ? errors : null;
}
