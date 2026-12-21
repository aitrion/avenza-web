"use client";

import { CalendarRange } from "lucide-react";

import { filterSelectClass } from "@/components/data/search-bar";
import { formatIsoDate, todayIsoDate } from "@/lib/format/date";
import { cn } from "@/lib/utils";

import {
  REPORT_RANGE_LABELS,
  REPORT_RANGE_PRESETS,
  type DateRange,
  type RangeErrors,
  type ReportRangePreset,
} from "../range";

interface RangePickerProps {
  preset: ReportRangePreset;
  /** The resolved range (preset dates, or the custom dates as typed). */
  range: DateRange;
  errors: RangeErrors | null;
  onPresetChange: (preset: ReportRangePreset) => void;
  onCustomChange: (range: Partial<DateRange>) => void;
  /** Shown under the picker, e.g. that the khata report ignores the range. */
  note?: string;
}

/** Shared date range for every report: presets plus a custom from/to, in India time. */
export function RangePicker({
  preset,
  range,
  errors,
  onPresetChange,
  onCustomChange,
  note,
}: RangePickerProps) {
  const today = todayIsoDate();
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-start">
        <div className="col-span-2 flex min-w-0 flex-col gap-1 sm:col-span-1">
          <label htmlFor="report-range" className="text-xs font-semibold text-muted-foreground">
            Date range
          </label>
          <select
            id="report-range"
            value={preset}
            onChange={(event) => onPresetChange(event.target.value as ReportRangePreset)}
            className={filterSelectClass}
          >
            {REPORT_RANGE_PRESETS.map((value) => (
              <option key={value} value={value}>
                {REPORT_RANGE_LABELS[value]}
              </option>
            ))}
          </select>
        </div>
        {preset === "custom" ? (
          <>
            <DateField
              id="report-from"
              label="From"
              value={range.from}
              max={today}
              error={errors?.from}
              onChange={(from) => onCustomChange({ from })}
            />
            <DateField
              id="report-to"
              label="To"
              value={range.to}
              min={range.from || undefined}
              max={today}
              error={errors?.to}
              onChange={(to) => onCustomChange({ to })}
            />
          </>
        ) : null}
      </div>
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <CalendarRange aria-hidden="true" className="size-3.5" />
        {errors
          ? "Fix the dates to see the report."
          : range.from === range.to
            ? `${formatIsoDate(range.from)} · India time`
            : `${formatIsoDate(range.from)} to ${formatIsoDate(range.to)} · India time`}
      </p>
      {note ? <p className="text-xs font-medium text-foreground">{note}</p> : null}
    </div>
  );
}

function DateField({
  id,
  label,
  value,
  min,
  max,
  error,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  min?: string | undefined;
  max?: string | undefined;
  error?: string | undefined;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="text-xs font-semibold text-muted-foreground">
        {label}
      </label>
      <input
        id={id}
        type="date"
        value={value}
        min={min}
        max={max}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => onChange(event.target.value)}
        className={cn(filterSelectClass, error && "border-destructive")}
      />
      {error ? (
        <p id={`${id}-error`} className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
