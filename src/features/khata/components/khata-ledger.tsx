"use client";

import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  ReceiptText,
  RotateCcw,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { billHref } from "@/features/billing/links";
import { paymentMethodLabel } from "@/features/billing/schemas";
import { formatIsoDate } from "@/lib/format/date";
import { formatPaise } from "@/lib/format/money";
import { cn } from "@/lib/utils";

import {
  canReverseEntry,
  entryDirection,
  khataEntryLabel,
  reversedEntryIds,
  type KhataEntry,
} from "../schemas";

const STYLE: Record<string, { icon: LucideIcon; bubble: string }> = {
  debit: { icon: ReceiptText, bubble: "bg-rose-50 text-rose-700" },
  payment: { icon: ArrowDownLeft, bubble: "bg-emerald-50 text-emerald-700" },
  reversal: { icon: Undo2, bubble: "bg-slate-100 text-slate-700" },
};

function monthOf(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})/.exec(isoDate);
  if (!match) return "";
  return new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1));
}

interface KhataLedgerProps {
  shopId: string;
  /** Newest first, as the API sends them. */
  entries: KhataEntry[];
  /** Shown only with khata.manage: opens the reverse dialog. */
  onReverse?: ((entry: KhataEntry) => void) | undefined;
  /** Where an entry's invoice number links to; the shop's bill page by default. */
  billLink?: ((billId: string) => Route) | undefined;
}

/**
 * A customer's khata entries (jai-mata-di KhataLedger): date, type, invoice
 * link, the amount owed (+) or paid (−) and the balance after it. Reversed
 * entries are struck through and linked to their reversal.
 */
export function KhataLedger({ shopId, entries, onReverse, billLink }: KhataLedgerProps) {
  const linkToBill = billLink ?? ((billId: string) => billHref(shopId, billId));
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const reversed = reversedEntryIds(entries);
  const reversalOf = new Map(
    entries.flatMap((entry) => (entry.reversedEntryId ? [[entry.reversedEntryId, entry]] : [])),
  );

  const groups: { month: string; items: { entry: KhataEntry; index: number }[] }[] = [];
  entries.forEach((entry, index) => {
    const month = monthOf(entry.entryDate);
    const last = groups.at(-1);
    if (last?.month === month) last.items.push({ entry, index });
    else groups.push({ month, items: [{ entry, index }] });
  });

  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <section key={group.month} aria-label={group.month}>
          <p className="mb-2 px-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {group.month}
          </p>
          <ul className="divide-y divide-slate-100 overflow-hidden card-surface">
            {group.items.map(({ entry, index }) => {
              const style = STYLE[entry.type] ?? {
                icon: BookOpen,
                bubble: "bg-slate-100 text-slate-700",
              };
              const Icon = style.icon;
              const direction = entryDirection(entry, byId, entries[index + 1]?.balanceAfterPaise);
              const isReversed = reversed.has(entry.id);
              const reversal = reversalOf.get(entry.id);
              const original = entry.reversedEntryId ? byId.get(entry.reversedEntryId) : undefined;
              const owed = direction === "debit";
              return (
                <li
                  key={entry.id}
                  id={`entry-${entry.id}`}
                  data-testid="khata-row"
                  className="flex items-start gap-3 px-4 py-3.5 sm:gap-4 sm:px-5"
                >
                  <span
                    className={cn(
                      "flex size-10 shrink-0 items-center justify-center rounded-xl",
                      style.bubble,
                    )}
                  >
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span
                        className={cn(
                          "font-semibold text-foreground",
                          isReversed && "text-muted-foreground line-through",
                        )}
                      >
                        {khataEntryLabel(entry)}
                      </span>
                      {entry.invoiceNumber && entry.billId ? (
                        <Link
                          href={linkToBill(entry.billId)}
                          className="text-sm font-semibold text-primary-dark hover:underline"
                        >
                          {entry.invoiceNumber}
                        </Link>
                      ) : null}
                      {isReversed ? (
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                          Reversed
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {formatIsoDate(entry.entryDate)}
                      {entry.method ? ` · ${paymentMethodLabel(entry.method)}` : ""} · by{" "}
                      {entry.createdBy.name}
                    </p>
                    {entry.note ? (
                      <p className="mt-0.5 text-xs break-words text-slate-700">{entry.note}</p>
                    ) : null}
                    {entry.type === "reversal" && original ? (
                      <a
                        href={`#entry-${original.id}`}
                        className="mt-0.5 inline-block text-xs font-semibold text-primary-dark hover:underline"
                      >
                        Reverses {khataEntryLabel(original).toLowerCase()} of{" "}
                        {formatPaise(original.amountPaise)} ({formatIsoDate(original.entryDate)})
                      </a>
                    ) : null}
                    {reversal ? (
                      <a
                        href={`#entry-${reversal.id}`}
                        className="mt-0.5 block text-xs font-semibold text-primary-dark hover:underline"
                      >
                        See the reversal ({formatIsoDate(reversal.entryDate)})
                      </a>
                    ) : null}
                  </div>
                  <div className="shrink-0 text-right">
                    <p
                      className={cn(
                        "inline-flex items-center gap-0.5 font-bold tabular-nums",
                        owed ? "text-red-700" : "text-emerald-800",
                        isReversed && "line-through opacity-70",
                      )}
                    >
                      {owed ? (
                        <ArrowUpRight aria-hidden="true" className="size-4" />
                      ) : (
                        <ArrowDownLeft aria-hidden="true" className="size-4" />
                      )}
                      <span className="sr-only">{owed ? "Owed " : "Paid "}</span>
                      {owed ? "+" : "−"}
                      {formatPaise(entry.amountPaise)}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                      Balance {formatPaise(entry.balanceAfterPaise)}
                    </p>
                    {onReverse && canReverseEntry(entry, reversed) ? (
                      <button
                        type="button"
                        onClick={() => onReverse(entry)}
                        className="mt-1 inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-slate-600 hover:bg-red-50 hover:text-red-700"
                      >
                        <RotateCcw aria-hidden="true" className="size-3.5" />
                        Reverse
                        <span className="sr-only">
                          {" "}
                          {khataEntryLabel(entry).toLowerCase()} of {formatPaise(entry.amountPaise)}
                        </span>
                      </button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
