"use client";

import { Tag, X } from "lucide-react";
import { useState } from "react";

import { formatPaise } from "@/lib/format/money";
import { cn } from "@/lib/utils";

import type { PosDraft } from "../../pos-draft";

interface DiscountEditorProps {
  value: PosDraft["discount"];
  onChange: (discount: PosDraft["discount"]) => void;
  /** The server's discount for the current draft (preview). */
  serverDiscountPaise: number | null;
  error?: string | undefined;
}

const PERCENT_PRESETS = ["2", "5", "10"];

/**
 * Bill discount in rupees or percent (jai-mata-di DiscountEditor). Shown only
 * with bill.discount. The server spreads it across lines and returns the amount.
 */
export function DiscountEditor({
  value,
  onChange,
  serverDiscountPaise,
  error,
}: DiscountEditorProps) {
  const [open, setOpen] = useState(false);
  const active = open || value.input.trim() !== "";

  if (!active) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 text-sm font-semibold text-slate-600 transition hover:border-primary hover:bg-primary/5 hover:text-primary-dark"
      >
        <Tag aria-hidden="true" className="size-4" />
        Add discount
      </button>
    );
  }

  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
      <div className="mb-2.5 flex items-center justify-between">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
          <Tag aria-hidden="true" className="size-4" />
          Discount
        </p>
        <button
          type="button"
          onClick={() => {
            onChange({ ...value, input: "" });
            setOpen(false);
          }}
          className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-slate-600 hover:bg-white hover:text-red-700"
        >
          <X aria-hidden="true" className="size-3.5" />
          Remove<span className="sr-only"> discount</span>
        </button>
      </div>
      <div className="flex gap-2">
        <div
          role="group"
          aria-label="Discount type"
          className="flex h-11 shrink-0 rounded-xl border border-slate-300 bg-white p-1"
        >
          {(["amount", "percent"] as const).map((type) => (
            <button
              key={type}
              type="button"
              aria-pressed={value.type === type}
              onClick={() => onChange({ ...value, type })}
              className={cn(
                "w-10 rounded-lg text-sm font-bold transition",
                value.type === type
                  ? "bg-primary text-white shadow-sm"
                  : "text-slate-600 hover:text-foreground",
              )}
            >
              {type === "amount" ? "₹" : "%"}
              <span className="sr-only">{type === "amount" ? " rupees" : " percent"}</span>
            </button>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          <label htmlFor="bill-discount" className="sr-only">
            Discount {value.type === "amount" ? "in rupees" : "in percent"}
          </label>
          <input
            id="bill-discount"
            inputMode="decimal"
            autoComplete="off"
            autoFocus={open && value.input === ""}
            value={value.input}
            onChange={(event) => onChange({ ...value, input: event.target.value })}
            placeholder={value.type === "amount" ? "e.g. 50" : "e.g. 5"}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "bill-discount-error" : undefined}
            className="h-11 w-full rounded-xl border border-input bg-white pr-24 pl-3.5 text-base font-semibold focus:border-primary focus:ring-4 focus:ring-primary/15 focus:outline-none"
          />
          {serverDiscountPaise !== null && serverDiscountPaise > 0 ? (
            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm font-semibold text-emerald-800 tabular-nums">
              −{formatPaise(serverDiscountPaise)}
            </span>
          ) : null}
        </div>
      </div>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {PERCENT_PRESETS.map((preset) => {
          const pressed = value.type === "percent" && value.input === preset;
          return (
            <button
              key={preset}
              type="button"
              aria-pressed={pressed}
              onClick={() => onChange({ type: "percent", input: preset })}
              className={cn(
                "h-8 rounded-lg border px-2.5 text-xs font-semibold transition",
                pressed
                  ? "border-emerald-700 bg-emerald-700 text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:border-emerald-600 hover:text-emerald-800",
              )}
            >
              {preset}% off
            </button>
          );
        })}
      </div>
      {error ? (
        <p id="bill-discount-error" className="mt-2 text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
