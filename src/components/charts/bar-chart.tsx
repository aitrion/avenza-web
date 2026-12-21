import { useId } from "react";

import { cn } from "@/lib/utils";

export interface BarPoint {
  key: string;
  value: number;
  /** Full label for the tooltip and the table view, e.g. "Mon, 21 Dec". */
  label: string;
  /** Short x-axis label, e.g. "21" or "Today". */
  tick: string;
  /** Second line in the tooltip and table, e.g. "3 bills". */
  detail?: string;
  /** Marks the current period (today, this month); its tick is bold too, never colour alone. */
  highlight?: boolean;
}

interface BarChartProps {
  points: readonly BarPoint[];
  /** Formats a value for the y-axis peak, tooltip and table (formatPaise for money). */
  formatValue: (value: number) => string;
  /** Names the chart for screen readers and captions the table view. */
  title: string;
  /** Table view column headers. */
  periodHeader?: string;
  valueHeader?: string;
  detailHeader?: string;
  /** Adds a "Show as table" disclosure with every value. Turn off when the page already has the table. */
  tableView?: boolean;
  /** Shown over the plot when every value is zero. */
  emptyText?: string;
  className?: string;
}

/** Bars stay individually focusable (with a tooltip) up to this many; beyond, the table view carries the values. */
const MAX_FOCUSABLE = 62;

/** Which ticks to print so that at most `max` labels show; the last one always shows. */
function tickStep(count: number, max: number): number {
  return Math.max(1, Math.ceil(count / max));
}

/**
 * A single-series column chart in plain CSS (jai-mata-di `SalesChart`), with no
 * chart library. Columns are capped at 24 px, rounded only at the data end and
 * separated by a 2 px gap. Each column shows its value on hover and keyboard
 * focus, and the optional table view lists every value, so no number depends on
 * the tooltip or on colour.
 */
export function BarChart({
  points,
  formatValue,
  title,
  periodHeader = "Period",
  valueHeader = "Value",
  detailHeader,
  tableView = true,
  emptyText = "Nothing to show for this period yet.",
  className,
}: BarChartProps) {
  const id = useId();
  const max = Math.max(0, ...points.map((point) => point.value));
  const last = points.length - 1;
  const focusable = points.length <= MAX_FOCUSABLE;
  const wideStep = tickStep(points.length, 10);
  const phoneStep = tickStep(points.length, 5);
  const showTick = (index: number, step: number) => index === last || (last - index) % step === 0;

  return (
    <figure className={cn("flex flex-col", className)}>
      <div className="relative flex min-h-44 flex-1 flex-col sm:min-h-52">
        <div className="relative flex-1">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex flex-col justify-between"
          >
            <div className="border-t border-dashed border-slate-200">
              {max > 0 ? (
                <span className="relative -top-2 bg-card pr-1.5 text-[10px] font-medium text-muted-foreground tabular-nums">
                  {formatValue(max)}
                </span>
              ) : null}
            </div>
            <div className="border-t border-dashed border-slate-100" />
            <div className="border-t border-dashed border-slate-100" />
            <div className="border-t border-slate-300" />
          </div>

          {max === 0 ? (
            <p className="absolute inset-x-0 top-1/3 text-center text-sm text-muted-foreground">
              {emptyText}
            </p>
          ) : null}

          <div
            role={focusable ? "group" : undefined}
            aria-label={focusable ? title : undefined}
            aria-hidden={focusable ? undefined : true}
            className="absolute inset-0 flex items-end gap-0.5"
          >
            {points.map((point, index) => {
              const pct = max > 0 ? (point.value / max) * 100 : 0;
              const align =
                index < 3 ? "left-0" : index > last - 3 ? "right-0" : "left-1/2 -translate-x-1/2";
              const name = `${point.label}: ${formatValue(point.value)}${point.detail ? `, ${point.detail}` : ""}`;
              return (
                <div
                  key={point.key}
                  role={focusable ? "img" : undefined}
                  aria-label={focusable ? name : undefined}
                  tabIndex={focusable ? 0 : undefined}
                  className="group relative flex h-full min-w-0 flex-1 cursor-default items-end justify-center rounded-md outline-none hover:bg-slate-100/70 focus-visible:bg-slate-100/70 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div
                    className={cn(
                      "w-full max-w-6 rounded-t-[4px] transition-colors",
                      point.value > 0
                        ? point.highlight
                          ? "bg-primary-dark"
                          : "bg-primary group-hover:bg-primary-dark group-focus-visible:bg-primary-dark"
                        : "bg-slate-300",
                    )}
                    style={{ height: point.value > 0 ? `max(${pct}%, 4px)` : "2px" }}
                  />
                  <div
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute bottom-full z-10 mb-2 hidden rounded-xl bg-slate-900 px-3 py-2 text-xs whitespace-nowrap text-white shadow-xl group-hover:block group-focus-visible:block",
                      align,
                    )}
                  >
                    <p className="font-semibold tabular-nums">{formatValue(point.value)}</p>
                    <p className="text-slate-300">
                      {point.label}
                      {point.detail ? ` · ${point.detail}` : ""}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div aria-hidden="true" className="mt-2 flex gap-0.5">
          {points.map((point, index) => (
            <div
              key={point.key}
              className={cn(
                "flex min-w-0 flex-1 justify-center text-[10px] leading-tight whitespace-nowrap sm:text-[11px]",
                index === last && "justify-end",
                index === 0 && "justify-start",
                point.highlight ? "font-bold text-primary-dark" : "text-muted-foreground",
                !showTick(index, phoneStep) && "max-sm:invisible",
                !showTick(index, wideStep) && "sm:invisible",
              )}
            >
              {point.tick}
            </div>
          ))}
        </div>
      </div>

      {tableView ? (
        <details className="mt-3 text-sm">
          <summary className="inline-flex min-h-9 cursor-pointer items-center rounded-lg px-1 font-semibold text-primary-dark hover:underline">
            Show as table
          </summary>
          <div className="mt-2 max-h-72 overflow-auto rounded-xl border border-border">
            <table className="w-full text-sm" aria-describedby={`${id}-caption`}>
              <caption id={`${id}-caption`} className="sr-only">
                {title}
              </caption>
              <thead className="sticky top-0 bg-slate-50 text-xs text-muted-foreground uppercase">
                <tr>
                  <th scope="col" className="px-3 py-2 text-left font-semibold">
                    {periodHeader}
                  </th>
                  <th scope="col" className="px-3 py-2 text-right font-semibold">
                    {valueHeader}
                  </th>
                  {detailHeader ? (
                    <th scope="col" className="px-3 py-2 text-right font-semibold">
                      {detailHeader}
                    </th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {points.map((point) => (
                  <tr key={point.key} className="border-t border-slate-100">
                    <th scope="row" className="px-3 py-1.5 text-left font-medium">
                      {point.label}
                    </th>
                    <td className="px-3 py-1.5 text-right tabular-nums">
                      {formatValue(point.value)}
                    </td>
                    {detailHeader ? (
                      <td className="px-3 py-1.5 text-right text-muted-foreground tabular-nums">
                        {point.detail ?? ""}
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      ) : null}
    </figure>
  );
}
