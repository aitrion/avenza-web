import { ArrowDown, ArrowUp, Minus } from "lucide-react";

import { cn } from "@/lib/utils";

/** "12 → 15 (+3)" before a stock change, with a low/out warning in words. */
export function StockChangePreview({
  available,
  change,
  unit,
  threshold,
}: {
  available: number;
  /** null while the input is incomplete. */
  change: number | null;
  unit: string;
  threshold: number;
}) {
  const next = change === null ? null : available + change;
  const Icon = change === null || change === 0 ? Minus : change > 0 ? ArrowUp : ArrowDown;
  return (
    <div
      aria-live="polite"
      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm"
    >
      <span className="text-muted-foreground">
        Now <span className="font-semibold text-foreground tabular-nums">{available}</span> {unit}
      </span>
      <span className="flex items-center gap-1.5 font-semibold text-foreground tabular-nums">
        <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
        After {next === null ? "–" : next} {unit}
        {change !== null && change !== 0 ? (
          <span className={cn(change > 0 ? "text-success-strong" : "text-destructive")}>
            ({change > 0 ? "+" : "−"}
            {Math.abs(change)})
          </span>
        ) : null}
      </span>
      {next !== null && next < 0 ? (
        <span className="w-full text-sm font-semibold text-destructive">
          That would take stock below zero.
        </span>
      ) : next !== null && next === 0 ? (
        <span className="w-full text-xs font-semibold text-destructive">
          Out of stock after this.
        </span>
      ) : next !== null && next <= threshold ? (
        <span className="w-full text-xs font-semibold text-warning-strong">
          Low stock after this (alert at {threshold}).
        </span>
      ) : null}
    </div>
  );
}
