"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";

import { describedBy, FieldShell, inputClass, type FieldShellProps } from "./text-field";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_VALUE = /^(\d{4})-(0[1-9]|1[0-2])$/;

interface MonthYearInputProps extends Omit<FieldShellProps, "children"> {
  /** "YYYY-MM", or "" when not set. */
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  /** Years offered, relative to this year: { from: -1, to: 10 } for an expiry date. */
  years: { from: number; to: number };
  disabled?: boolean;
  /** For tests and server rendering; defaults to this year. */
  currentYear?: number;
}

/**
 * Month and year only (MM / YYYY), as printed on packs (jai-mata-di
 * MonthYearInput). Two native selects instead of `<input type="month">`, which
 * Safari and Firefox on a computer show as a plain text box. Gives "YYYY-MM" once
 * both are picked and "" otherwise. Use with a React Hook Form `Controller`.
 */
export function MonthYearInput({
  id,
  label,
  error,
  hint,
  labelSuffix,
  className,
  value,
  onChange,
  onBlur,
  years,
  disabled = false,
  currentYear = new Date().getFullYear(),
}: MonthYearInputProps) {
  const match = MONTH_VALUE.exec(value);
  // A half-picked value (month without year) lives here until both are chosen.
  const [draft, setDraft] = useState({ mm: match?.[2] ?? "", yyyy: match?.[1] ?? "" });
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    // Reset from outside (form reset): adopt it.
    setLastValue(value);
    setDraft({ mm: match?.[2] ?? "", yyyy: match?.[1] ?? "" });
  }

  const yearList: string[] = [];
  for (let year = currentYear + years.to; year >= currentYear + years.from; year--) {
    yearList.push(String(year));
  }
  if (draft.yyyy && !yearList.includes(draft.yyyy)) yearList.push(draft.yyyy);

  function update(mm: string, yyyy: string) {
    setDraft({ mm, yyyy });
    const next = mm && yyyy ? `${yyyy}-${mm}` : "";
    setLastValue(next);
    onChange(next);
  }

  const selectClass = cn(inputClass, "appearance-none pr-9");
  const described = describedBy(id, error, hint);

  return (
    <FieldShell
      id={id}
      label={label}
      error={error}
      hint={hint}
      labelSuffix={labelSuffix}
      className={className}
    >
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <select
            id={id}
            aria-label={`${typeof label === "string" ? label : "Date"}: month`}
            aria-invalid={error ? true : undefined}
            aria-describedby={described}
            value={draft.mm}
            disabled={disabled}
            onBlur={onBlur}
            onChange={(event) => update(event.target.value, draft.yyyy)}
            className={selectClass}
          >
            <option value="">MM</option>
            {MONTHS.map((name, index) => {
              const mm = String(index + 1).padStart(2, "0");
              return (
                <option key={mm} value={mm}>
                  {mm} ({name})
                </option>
              );
            })}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
        </div>
        <span aria-hidden="true" className="text-muted-foreground">
          /
        </span>
        <div className="relative flex-1">
          <select
            aria-label={`${typeof label === "string" ? label : "Date"}: year`}
            aria-invalid={error ? true : undefined}
            aria-describedby={described}
            value={draft.yyyy}
            disabled={disabled}
            onBlur={onBlur}
            onChange={(event) => update(draft.mm, event.target.value)}
            className={selectClass}
          >
            <option value="">YYYY</option>
            {yearList.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
        </div>
      </div>
    </FieldShell>
  );
}

/** "2027-03" → "03/2027"; anything else → "". */
export function formatMonthYear(value: string | null | undefined): string {
  const match = value ? MONTH_VALUE.exec(value) : null;
  return match ? `${match[2]}/${match[1]}` : "";
}
