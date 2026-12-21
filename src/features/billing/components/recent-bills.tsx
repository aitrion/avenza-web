import { ReceiptText } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { CardTitle, DashCard } from "@/components/dashboard";
import { Avatar } from "@/components/data/avatar";
import { EmptyState } from "@/components/states";
import { formatIsoDate } from "@/lib/format/date";
import { formatPaise } from "@/lib/format/money";

import { billHref, billsHref } from "../links";
import type { BillSummary } from "../schemas";
import { BillStatusBadge, PaymentStatusBadge } from "./bill-bits";

interface RecentBillsCardProps {
  shopId: string;
  /** Server-chosen bills, newest first (the dashboard's `recentBills`). */
  bills: readonly BillSummary[];
  title?: string;
  hint?: string;
  /** Shows who created each bill (owners see everyone's bills). */
  showCreator?: boolean;
  /** Action in the empty state, e.g. a "New bill" button. */
  emptyAction?: ReactNode;
  /** The bill date treated as today, for the "Today" tag. */
  today?: string;
  className?: string;
  delay?: number;
}

/**
 * The newest bills as rows that open the bill (jai-mata-di "Recent bills"
 * card). Presentational: the dashboards pass the bills their endpoint returned.
 */
export function RecentBillsCard({
  shopId,
  bills,
  title = "Recent bills",
  hint = "Tap a bill to open it",
  showCreator = false,
  emptyAction,
  today,
  className,
  delay,
}: RecentBillsCardProps) {
  return (
    <DashCard flush className={className} delay={delay} aria-labelledby="recent-bills-title">
      <div className="px-4 pt-4 sm:px-6 sm:pt-6">
        <CardTitle
          id="recent-bills-title"
          title={title}
          hint={hint}
          link={{ href: billsHref(shopId), label: "View all" }}
        />
      </div>
      {bills.length === 0 ? (
        <div className="px-4 pt-3 pb-2 sm:px-6">
          <EmptyState
            compact
            icon={ReceiptText}
            title="No bills yet"
            description="Your bills will show up here."
            action={emptyAction}
          />
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-slate-100">
          {bills.map((bill) => (
            <li key={bill.id}>
              <Link
                href={billHref(shopId, bill.id)}
                className="group flex items-center gap-3 px-4 py-3 transition hover:bg-slate-50 focus-visible:bg-slate-50 sm:px-6"
              >
                <Avatar name={bill.customer.name || "Walk-in"} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <span className="truncate">{bill.customer.name || "Walk-in customer"}</span>
                    {today && bill.billDate === today ? (
                      <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        Today
                      </span>
                    ) : null}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    <span className="font-mono">{bill.invoiceNumber}</span> ·{" "}
                    {formatIsoDate(bill.billDate)} · {bill.itemCount} item
                    {bill.itemCount === 1 ? "" : "s"}
                    {showCreator ? ` · ${bill.createdBy.name}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span
                    className={
                      bill.status === "cancelled"
                        ? "text-sm font-semibold tabular-nums line-through opacity-70"
                        : "text-sm font-semibold tabular-nums"
                    }
                  >
                    {formatPaise(bill.grandTotalPaise)}
                  </span>
                  {bill.status === "cancelled" ? (
                    <BillStatusBadge status={bill.status} />
                  ) : (
                    <PaymentStatusBadge status={bill.payment.status} />
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </DashCard>
  );
}
