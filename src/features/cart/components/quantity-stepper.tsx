"use client";

import { Minus, Plus } from "lucide-react";

import { MAX_LINE_QUANTITY } from "@/stores/cart-store";
import { cn } from "@/lib/utils";

interface QuantityStepperProps {
  /** Names the product, e.g. "Quantity of Parle-G". */
  label: string;
  value: number;
  onChange: (next: number) => void;
  max?: number;
  className?: string;
}

/**
 * − [n] + with 44 px targets for phones. The value can't go below 1 (remove the
 * line instead) or above the cap (50 per line in the UI).
 */
export function QuantityStepper({
  label,
  value,
  onChange,
  max = MAX_LINE_QUANTITY,
  className,
}: QuantityStepperProps) {
  const button =
    "inline-flex size-11 items-center justify-center rounded-xl text-primary-dark transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("inline-flex items-center rounded-2xl border border-input bg-card", className)}
    >
      <button
        type="button"
        className={button}
        onClick={() => onChange(value - 1)}
        disabled={value <= 1}
        aria-label="Decrease quantity"
      >
        <Minus aria-hidden="true" className="size-4" />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={1}
        max={max}
        value={value}
        aria-label="Quantity"
        onChange={(event) => {
          const next = Number(event.target.value);
          if (Number.isFinite(next) && next >= 1) onChange(Math.min(max, Math.trunc(next)));
        }}
        className="h-11 w-12 [appearance:textfield] bg-transparent text-center text-base font-semibold tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <button
        type="button"
        className={button}
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label="Increase quantity"
      >
        <Plus aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}
