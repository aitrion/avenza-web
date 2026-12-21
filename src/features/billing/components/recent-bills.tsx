"use client";

import { useQuery } from "@tanstack/react-query";
import { ReceiptText } from "lucide-react";
import Link from "next/link";

import { CardTitle, DashCard } from "@/components/dashboard";
import { EmptyState, LoadingState, QueryState } from "@/components/states";
import { formatIsoDate } from "@/lib/format/date";
import { formatPaise } from "@/lib/format/money";

import { billHref, billsHref } from "../links";
import { billQueries } from "../queries";
import type { BillListQuery } from "../schemas";
import { BillStatusBadge, PaymentStatusBadge } from "./bill-bits";

const RECENT: BillListQuery = {
  q: "",
  from: "",
  to: "",
  status: "all",
  paymentStatus: "all",
  paymentMethod: "all",
  createdBy: "",
  sort: "-createdAt",
  page: 1,
  pageSize: 6,
};

/**
 * The newest bills as compact rows (dashboard card). Employees get their own
 * bills only (the server filters). Reusable by the M5 dashboards.
 */
export function RecentBills({ shopId, className }: { shopId: string; className?: string }) {
  const bills = useQuery(billQueries.list(shopId, RECENT));
  return (
    <DashCard className={className} aria-labelledby="recent-bills-title">
      <CardTitle
        id="recent-bills-title"
        title="Recent bills"
        hint="Newest first"
        link={{ href: billsHref(shopId), label: "All bills" }}
      />
      <div className="mt-3">
        <QueryState
          query={bills}
          errorTitle="We couldn't load recent bills"
          loading={<LoadingState label="Loading bills…" rows={3} />}
          isEmpty={(page) => page.data.length === 0}
          empty={<EmptyState compact icon={ReceiptText} title="No bills yet" />}
        >
          {(page) => (
            <ul className="divide-y divide-slate-100">
              {page.data.map((bill) => (
                <li key={bill.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <Link
                      href={billHref(shopId, bill.id)}
                      className="font-semibold text-foreground hover:text-primary-dark"
                    >
                      {bill.invoiceNumber}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">
                      {formatIsoDate(bill.billDate)} · {bill.customer.name || "Walk-in"} ·{" "}
                      {bill.createdBy.name}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="font-semibold tabular-nums">
                      {formatPaise(bill.grandTotalPaise)}
                    </span>
                    {bill.status === "cancelled" ? (
                      <BillStatusBadge status={bill.status} />
                    ) : (
                      <PaymentStatusBadge status={bill.payment.status} />
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </QueryState>
      </div>
    </DashCard>
  );
}
