"use client";

import { Loader2 } from "lucide-react";

import { formatBps } from "@/lib/constants/gst";
import { formatPaise } from "@/lib/format/money";

import type { BillPreview } from "../../schemas";

interface TotalsPanelProps {
  preview: BillPreview | undefined;
  /** The preview doesn't match the draft yet (debouncing or loading). */
  updating: boolean;
  /** A running sum shown only before the first preview, labelled as an estimate. */
  provisionalPaise: number;
  hasLines: boolean;
  error: string | null;
}

/**
 * The server's totals for the draft (POST …/bills/preview). The client never
 * calculates authoritative totals; a running sum appears only until the first
 * preview arrives and is labelled as an estimate.
 */
export function TotalsPanel({
  preview,
  updating,
  provisionalPaise,
  hasLines,
  error,
}: TotalsPanelProps) {
  const totals = preview?.totals;
  return (
    <section aria-labelledby="totals-title" className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 id="totals-title" className="text-base font-semibold">
          Bill total
        </h2>
        <p aria-live="polite" className="text-xs text-muted-foreground">
          {updating && hasLines ? (
            <span className="inline-flex items-center gap-1">
              <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
              Updating totals…
            </span>
          ) : null}
        </p>
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
        >
          {error}
        </p>
      ) : null}

      {!hasLines ? (
        <p className="text-sm text-muted-foreground">Add products to see the total.</p>
      ) : totals ? (
        <div className={updating ? "opacity-60 transition-opacity" : undefined}>
          <dl className="space-y-1.5 text-sm" aria-label="Totals from the server">
            <Row label="Subtotal" value={formatPaise(totals.subtotalPaise)} />
            {totals.discountPaise > 0 ? (
              <Row label="Discount" value={`−${formatPaise(totals.discountPaise)}`} />
            ) : null}
            {totals.taxPaise > 0 ? (
              <>
                <Row label="Taxable value" value={formatPaise(totals.taxablePaise)} />
                <Row label="CGST" value={formatPaise(totals.cgstPaise)} />
                <Row label="SGST" value={formatPaise(totals.sgstPaise)} />
              </>
            ) : null}
            {totals.roundOffPaise !== 0 ? (
              <Row
                label="Round off"
                value={`${totals.roundOffPaise > 0 ? "+" : "−"}${formatPaise(Math.abs(totals.roundOffPaise))}`}
              />
            ) : null}
            <div className="flex items-baseline justify-between border-t-2 border-slate-900 pt-2">
              <dt className="font-bold">Grand total</dt>
              <dd className="text-2xl font-bold tabular-nums" data-testid="grand-total">
                {formatPaise(totals.grandTotalPaise)}
              </dd>
            </div>
          </dl>
          {preview.taxBreakdown.length > 0 && totals.taxPaise > 0 ? (
            <details className="mt-3 rounded-lg bg-surface-2/70 px-3 py-2 text-xs">
              <summary className="cursor-pointer font-semibold text-foreground">
                GST breakdown
              </summary>
              <table className="mt-2 w-full">
                <thead>
                  <tr className="text-left text-muted-foreground">
                    <th scope="col" className="py-0.5 font-medium">
                      Rate
                    </th>
                    <th scope="col" className="py-0.5 text-right font-medium">
                      Taxable
                    </th>
                    <th scope="col" className="py-0.5 text-right font-medium">
                      CGST
                    </th>
                    <th scope="col" className="py-0.5 text-right font-medium">
                      SGST
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {preview.taxBreakdown.map((row) => (
                    <tr key={row.rateBps}>
                      <td className="py-0.5">{formatBps(row.rateBps)}</td>
                      <td className="py-0.5 text-right tabular-nums">
                        {formatPaise(row.taxablePaise)}
                      </td>
                      <td className="py-0.5 text-right tabular-nums">
                        {formatPaise(row.cgstPaise)}
                      </td>
                      <td className="py-0.5 text-right tabular-nums">
                        {formatPaise(row.sgstPaise)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          ) : null}
        </div>
      ) : (
        <div
          className="rounded-lg bg-surface-2/70 px-3 py-3 text-sm"
          data-testid="provisional-total"
        >
          <p className="text-muted-foreground">
            Estimate before discount and tax: <span className="sr-only">(provisional) </span>
            <span className="font-semibold text-foreground tabular-nums">
              ≈ {formatPaise(provisionalPaise)}
            </span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">The exact total appears in a moment.</p>
        </div>
      )}
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}
