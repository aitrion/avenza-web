"use client";

import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface FilterTab<T extends string> {
  value: T;
  label: string;
  /** Optional count or icon after the label. */
  suffix?: ReactNode;
}

interface FilterTabsProps<T extends string> {
  /** Names the group for screen readers, e.g. "Filter shops by status". */
  label: string;
  tabs: readonly FilterTab<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/**
 * Segmented status filter (All / Active / Expired …). Toggle buttons with
 * `aria-pressed`, scrolling sideways on narrow phones instead of wrapping.
 */
export function FilterTabs<T extends string>({
  label,
  tabs,
  value,
  onChange,
  className,
}: FilterTabsProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "-mx-1 flex max-w-full gap-1 overflow-x-auto rounded-2xl bg-card p-1 shadow-sm ring-1 ring-slate-200/80",
        className,
      )}
    >
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(tab.value)}
            className={cn(
              "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold whitespace-nowrap transition",
              active
                ? "bg-linear-to-br from-primary to-primary-dark text-white shadow-brand"
                : "text-slate-600 hover:bg-surface-2 hover:text-foreground",
            )}
          >
            {tab.label}
            {tab.suffix}
          </button>
        );
      })}
    </div>
  );
}
