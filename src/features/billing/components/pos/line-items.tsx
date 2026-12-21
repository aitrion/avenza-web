"use client";

import { AlertTriangle, Minus, PackageSearch, Plus, Trash2 } from "lucide-react";

import { ProductThumb } from "@/features/catalog/components/product-bits";
import { formatPaise, paiseToRupeesInput } from "@/lib/format/money";
import { cn } from "@/lib/utils";

import type { DraftLine } from "../../pos-draft";
import { expiryLabel, type BillItem } from "../../schemas";

interface LineItemsProps {
  lines: DraftLine[];
  /** The server preview's item for each product (amounts are the server's). */
  previewItems: ReadonlyMap<string, BillItem>;
  /** Show line amounts as provisional (preview not current). */
  stale: boolean;
  canEditPrice: boolean;
  /** Line problems from the form (quantity, price). */
  problems: Record<string, string>;
  /** insufficient_stock from the server: productId → available. */
  stockErrors: Record<string, number>;
  /** The line that was just added or bumped, briefly highlighted. */
  highlightKey: string | null;
  onQuantity: (key: string, quantity: number) => void;
  onFree: (key: string, free: number) => void;
  onPrice: (key: string, priceInput: string | null) => void;
  onRemove: (key: string) => void;
}

const GRID =
  "@min-[44rem]:grid-cols-[minmax(10rem,1fr)_7.5rem_4rem_6.5rem_6.5rem_2.5rem] @min-[44rem]:items-center";

function digits(value: string): number {
  const n = Number(value.replace(/\D/g, ""));
  return Number.isFinite(n) ? n : 0;
}

/**
 * The bill's lines (jai-mata-di BillItemsEditor): quantity with − / +, free
 * quantity, unit price (editable with bill.discount), stock hint, batch/expiry,
 * the server's line amount, remove. Stacks on narrow containers.
 */
export function LineItems({
  lines,
  previewItems,
  stale,
  canEditPrice,
  problems,
  stockErrors,
  highlightKey,
  onQuantity,
  onFree,
  onPrice,
  onRemove,
}: LineItemsProps) {
  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/60 px-6 py-10 text-center">
        <span className="mb-3 flex size-12 items-center justify-center rounded-full bg-white text-primary-dark shadow-sm">
          <PackageSearch aria-hidden="true" className="size-6" />
        </span>
        <p className="font-semibold text-foreground">No items yet</p>
        <p className="mt-1 max-w-[22rem] text-sm text-muted-foreground">
          Search for a product or scan its barcode. Scanning the same product again adds one more.
        </p>
      </div>
    );
  }

  return (
    <div className="@container overflow-hidden rounded-xl border border-slate-200">
      <div
        aria-hidden="true"
        className={cn(
          "hidden gap-x-2 bg-slate-50 px-3 py-2 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase @min-[44rem]:grid",
          GRID,
        )}
      >
        <span>Product</span>
        <span className="text-center">Qty</span>
        <span className="text-center">Free</span>
        <span>Rate</span>
        <span className="text-right">Amount</span>
        <span />
      </div>
      <ul aria-label="Bill items" className="divide-y divide-slate-100">
        {lines.map((line, index) => {
          const { product } = line;
          const name = product.name;
          const available = product.stock.available;
          const units = line.quantity + line.freeQuantity;
          const overStock = units > available;
          const serverAvailable = stockErrors[product.id];
          const problem = problems[line.key];
          const previewItem = previewItems.get(product.id);
          const fallback =
            line.priceInput !== null && canEditPrice
              ? null
              : product.sellingPricePaise * Math.max(0, line.quantity);
          const invalid = Boolean(problem) || serverAvailable !== undefined;
          return (
            <li
              key={line.key}
              data-line={product.id}
              data-invalid={invalid || undefined}
              className={cn(
                "grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-2 gap-y-2 px-3 py-3 transition-colors duration-700 @min-[44rem]:py-2",
                GRID,
                serverAvailable !== undefined
                  ? "bg-red-50 shadow-[inset_4px_0_0_var(--color-destructive)]"
                  : line.key === highlightKey
                    ? "bg-sky-50 shadow-[inset_4px_0_0_var(--color-primary)]"
                    : "bg-white",
              )}
            >
              {/* Product */}
              <div className="flex min-w-0 items-start gap-2.5">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-600">
                  {index + 1}
                </span>
                <ProductThumb product={product} size="sm" />
                <div className="min-w-0 flex-1">
                  <p
                    className="truncate text-sm leading-5 font-semibold text-foreground"
                    title={name}
                  >
                    {name}
                  </p>
                  <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                    <span className="font-mono">{product.sku}</span>
                    {product.batchNo ? <span>Batch {product.batchNo}</span> : null}
                    {product.expiryDate ? <span>Exp {expiryLabel(product.expiryDate)}</span> : null}
                    <span className={cn(overStock && "font-semibold text-amber-800")}>
                      {overStock ? (
                        <AlertTriangle aria-hidden="true" className="mr-0.5 inline size-3.5" />
                      ) : null}
                      {available.toLocaleString("en-IN")} {product.unit} in stock
                    </span>
                  </p>
                  {serverAvailable !== undefined ? (
                    <p role="alert" className="mt-1 text-xs font-semibold text-destructive">
                      Not enough stock: only {serverAvailable.toLocaleString("en-IN")}{" "}
                      {product.unit} available (quantity + free).
                    </p>
                  ) : problem ? (
                    <p role="alert" className="mt-1 text-xs font-semibold text-destructive">
                      {problem}
                    </p>
                  ) : null}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onRemove(line.key)}
                className="flex size-10 items-center justify-center rounded-lg text-slate-500 transition hover:bg-red-50 hover:text-red-700 @min-[44rem]:order-last @min-[44rem]:size-9"
              >
                <Trash2 aria-hidden="true" className="size-4" />
                <span className="sr-only">Remove {name}</span>
              </button>

              <div className="col-span-2 grid grid-cols-[4fr_2fr_3fr] items-end gap-2 @min-[44rem]:contents">
                {/* Quantity */}
                <div>
                  <span className="mb-0.5 block text-[11px] font-medium text-muted-foreground @min-[44rem]:hidden">
                    Qty
                  </span>
                  <div className="flex h-11 items-stretch overflow-hidden rounded-lg border border-input bg-white focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 @min-[44rem]:h-10">
                    <button
                      type="button"
                      onClick={() => onQuantity(line.key, Math.max(1, line.quantity - 1))}
                      disabled={line.quantity <= 1}
                      className="w-9 shrink-0 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                    >
                      <Minus aria-hidden="true" className="mx-auto size-4" />
                      <span className="sr-only">Decrease quantity of {name}</span>
                    </button>
                    <input
                      inputMode="numeric"
                      value={line.quantity === 0 ? "" : String(line.quantity)}
                      onChange={(event) => onQuantity(line.key, digits(event.target.value))}
                      onBlur={() => line.quantity < 1 && onQuantity(line.key, 1)}
                      onFocus={(event) => event.target.select()}
                      aria-label={`Quantity of ${name}`}
                      className="w-full min-w-0 border-x border-slate-200 text-center text-base font-semibold text-foreground tabular-nums focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => onQuantity(line.key, line.quantity + 1)}
                      className="w-9 shrink-0 text-slate-600 hover:bg-slate-50"
                    >
                      <Plus aria-hidden="true" className="mx-auto size-4" />
                      <span className="sr-only">Increase quantity of {name}</span>
                    </button>
                  </div>
                </div>

                {/* Free */}
                <div>
                  <span className="mb-0.5 block text-[11px] font-medium text-muted-foreground @min-[44rem]:hidden">
                    Free
                  </span>
                  <input
                    inputMode="numeric"
                    value={line.freeQuantity ? String(line.freeQuantity) : ""}
                    placeholder="0"
                    onChange={(event) => onFree(line.key, digits(event.target.value))}
                    aria-label={`Free quantity of ${name}`}
                    className="h-11 w-full rounded-lg border border-input bg-white px-1 text-center text-base font-semibold tabular-nums focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none @min-[44rem]:h-10"
                  />
                </div>

                {/* Rate */}
                <div>
                  <span className="mb-0.5 block text-[11px] font-medium text-muted-foreground @min-[44rem]:hidden">
                    Rate
                  </span>
                  {canEditPrice ? (
                    <div className="relative">
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted-foreground"
                      >
                        ₹
                      </span>
                      <input
                        inputMode="decimal"
                        value={line.priceInput ?? paiseToRupeesInput(product.sellingPricePaise)}
                        onChange={(event) => onPrice(line.key, event.target.value)}
                        onFocus={(event) => event.target.select()}
                        aria-label={`Unit price of ${name}`}
                        className="h-11 w-full rounded-lg border border-input bg-white pr-1 pl-6 text-base tabular-nums focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none @min-[44rem]:h-10"
                      />
                    </div>
                  ) : (
                    <p className="flex h-11 items-center text-sm tabular-nums @min-[44rem]:h-10">
                      {formatPaise(product.sellingPricePaise)}
                    </p>
                  )}
                </div>

                {/* Amount: the server's */}
                <div className="col-span-3 text-right @min-[44rem]:col-span-1">
                  <span className="sr-only">Amount: </span>
                  {previewItem && !stale ? (
                    <p className="flex h-10 items-center justify-end text-base font-semibold tabular-nums">
                      {formatPaise(previewItem.totalPaise)}
                    </p>
                  ) : fallback !== null ? (
                    <p
                      className="flex h-10 items-center justify-end text-sm text-muted-foreground italic tabular-nums"
                      title="Estimate before tax; the total updates in a moment"
                    >
                      ≈ {formatPaise(fallback)}
                      <span className="sr-only"> (estimate)</span>
                    </p>
                  ) : (
                    <p className="flex h-10 items-center justify-end text-sm text-muted-foreground">
                      …
                    </p>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
