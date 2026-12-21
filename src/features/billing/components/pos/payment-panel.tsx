"use client";

import { Banknote, CreditCard, Smartphone, Wallet, type LucideIcon } from "lucide-react";

import { formatPaise, paiseToRupeesInput } from "@/lib/format/money";
import { cn } from "@/lib/utils";

import { expectedPaymentStatus, resolvePaidPaise, type PosDraft } from "../../pos-draft";
import { PAYMENT_METHOD_LABELS, PAYMENT_METHODS, type PaymentMethod } from "../../schemas";
import { PaymentStatusBadge } from "../bill-bits";

const METHOD_ICONS: Record<PaymentMethod, LucideIcon> = {
  cash: Banknote,
  upi: Smartphone,
  card: CreditCard,
  other: Wallet,
};

interface PaymentPanelProps {
  draft: PosDraft;
  onChange: (payment: Partial<PosDraft["payment"]>) => void;
  /** The server's grand total, or null while the first preview loads. */
  grandTotalPaise: number | null;
  error?: string | undefined;
}

/**
 * Payment method and amount paid now, with "Full" and "None" quick picks, the
 * resulting status (paid / partly paid / pending) and the due that goes to the
 * customer's khata.
 */
export function PaymentPanel({ draft, onChange, grandTotalPaise, error }: PaymentPanelProps) {
  const { payment } = draft;
  const paid = grandTotalPaise === null ? null : resolvePaidPaise(draft, grandTotalPaise);
  const due =
    grandTotalPaise !== null && paid !== null ? Math.max(0, grandTotalPaise - paid) : null;
  const status =
    grandTotalPaise !== null && paid !== null && paid <= grandTotalPaise
      ? expectedPaymentStatus(paid, grandTotalPaise)
      : null;
  const inputValue =
    payment.mode === "full"
      ? grandTotalPaise !== null
        ? paiseToRupeesInput(grandTotalPaise)
        : ""
      : payment.paidInput;

  return (
    <section aria-labelledby="payment-title" className="space-y-3">
      <h2 id="payment-title" className="text-base font-semibold">
        Payment
      </h2>
      <div role="radiogroup" aria-label="Payment method" className="grid grid-cols-4 gap-1.5">
        {PAYMENT_METHODS.map((method) => {
          const Icon = METHOD_ICONS[method];
          const checked = payment.method === method;
          return (
            <button
              key={method}
              type="button"
              role="radio"
              aria-checked={checked}
              onClick={() => onChange({ method })}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border text-xs font-semibold transition",
                checked
                  ? "border-primary bg-primary text-white shadow-brand"
                  : "border-slate-200 bg-white text-slate-700 hover:border-primary/50",
              )}
            >
              <Icon aria-hidden="true" className="size-5" />
              {PAYMENT_METHOD_LABELS[method]}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="amount-paid" className="text-sm font-semibold">
          Amount paid now
        </label>
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 font-semibold text-muted-foreground"
            >
              ₹
            </span>
            <input
              id="amount-paid"
              inputMode="decimal"
              autoComplete="off"
              value={inputValue}
              onChange={(event) => onChange({ mode: "custom", paidInput: event.target.value })}
              onFocus={(event) => event.target.select()}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "amount-paid-error" : "amount-paid-status"}
              className="h-12 w-full rounded-xl border border-input bg-white pr-3 pl-8 text-lg font-semibold tabular-nums focus:border-primary focus:ring-4 focus:ring-primary/15 focus:outline-none"
            />
          </div>
          <button
            type="button"
            aria-pressed={payment.mode === "full"}
            onClick={() => onChange({ mode: "full", paidInput: "" })}
            className={cn(
              "h-12 rounded-xl border px-3 text-sm font-semibold",
              payment.mode === "full"
                ? "border-emerald-700 bg-emerald-700 text-white"
                : "border-slate-300 bg-white text-slate-700 hover:border-emerald-600",
            )}
          >
            Full
          </button>
          <button
            type="button"
            aria-pressed={payment.mode === "custom" && payment.paidInput.trim() === "0"}
            onClick={() => onChange({ mode: "custom", paidInput: "0" })}
            className={cn(
              "h-12 rounded-xl border px-3 text-sm font-semibold",
              payment.mode === "custom" && payment.paidInput.trim() === "0"
                ? "border-red-700 bg-red-700 text-white"
                : "border-slate-300 bg-white text-slate-700 hover:border-red-600",
            )}
          >
            None
          </button>
        </div>
        {error ? (
          <p id="amount-paid-error" className="text-sm font-medium text-destructive">
            {error}
          </p>
        ) : null}
      </div>

      <div
        id="amount-paid-status"
        aria-live="polite"
        className="flex items-center justify-between rounded-xl bg-surface-2/70 px-3 py-2.5 text-sm"
      >
        <span className="flex items-center gap-2">
          {status ? <PaymentStatusBadge status={status} /> : <span>—</span>}
        </span>
        <span className="font-semibold tabular-nums">
          {due !== null && due > 0 ? (
            <span className="text-red-700">Due {formatPaise(due)}</span>
          ) : due === 0 ? (
            <span className="text-emerald-800">No due</span>
          ) : null}
        </span>
      </div>
    </section>
  );
}
