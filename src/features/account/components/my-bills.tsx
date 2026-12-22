"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronRight, ReceiptText } from "lucide-react";
import Link from "next/link";

import { ListMetaBar, Pagination } from "@/components/data/pagination";
import { SelectField } from "@/components/forms/select-field";
import { EmptyState, LoadingState, QueryState } from "@/components/states";
import { BillStatusBadge, PaymentStatusBadge } from "@/features/billing/components/bill-bits";
import { useListParams } from "@/hooks/use-list-params";
import { formatIsoDate } from "@/lib/format/date";
import { formatPaise } from "@/lib/format/money";

import { myBillHref } from "../links";
import { accountQueries } from "../queries";
import type { MyBillSummary } from "../schemas";

/**
 * /account/bills: bills from every shop where the customer's record is linked
 * to this account (D12), newest first, filterable by shop. The shop list comes
 * from GET /me/khata, which lists every linked shop.
 */
export function MyBillsList() {
  const { params, setParams } = useListParams({ shopId: "" });
  const bills = useQuery(accountQueries.bills(params));
  const khata = useQuery(accountQueries.khata());
  const shops = khata.data?.shops ?? [];

  return (
    <div className="space-y-4">
      {shops.length > 1 || params.shopId ? (
        <SelectField
          id="bills-shop"
          label="Shop"
          className="sm:max-w-xs"
          value={params.shopId}
          onChange={(event) => setParams({ shopId: event.target.value })}
          options={[
            { value: "", label: "All shops" },
            ...shops.map((shop) => ({ value: shop.shopId, label: shop.shopName })),
          ]}
        />
      ) : null}
      <QueryState
        query={bills}
        errorTitle="We couldn't load your bills"
        loading={<LoadingState label="Loading your bills…" rows={5} />}
      >
        {({ data, meta }) =>
          data.length === 0 ? (
            <EmptyState
              icon={ReceiptText}
              title={params.shopId ? "No bills from this shop" : "No bills yet"}
              description="Bills appear here when a shop bills you with the phone number or email on your AVENZA account, and when your online orders are completed."
            />
          ) : (
            <div
              className="space-y-4"
              style={{ opacity: bills.isPlaceholderData ? 0.6 : 1 }}
              aria-busy={bills.isPlaceholderData || undefined}
            >
              <ListMetaBar
                meta={meta}
                itemLabel="bills"
                onPageSizeChange={(pageSize) => setParams({ pageSize })}
              />
              <ul aria-label="Bills" className="space-y-3">
                {data.map((bill) => (
                  <MyBillCard key={bill.id} bill={bill} />
                ))}
              </ul>
              <Pagination
                label="Bill pages"
                page={meta.page}
                totalPages={meta.totalPages}
                onPageChange={(page) => setParams({ page })}
              />
            </div>
          )
        }
      </QueryState>
    </div>
  );
}

/** One bill as a tappable card; works the same on phones and laptops. */
export function MyBillCard({ bill }: { bill: MyBillSummary }) {
  return (
    <li>
      <Link
        href={myBillHref(bill.id)}
        aria-label={`Bill ${bill.invoiceNumber} from ${bill.shopName}, ${formatPaise(bill.grandTotalPaise)}`}
        className="group flex items-center gap-3 card-surface p-4 transition hover:shadow-md focus-visible:ring-4 focus-visible:ring-primary/20 focus-visible:outline-none"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
          <ReceiptText aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-foreground">{bill.invoiceNumber}</p>
            <PaymentStatusBadge status={bill.payment.status} />
            <BillStatusBadge status={bill.status} />
          </div>
          <p className="truncate text-sm text-slate-700">{bill.shopName}</p>
          <p className="text-xs text-muted-foreground">
            {formatIsoDate(bill.billDate)} · {bill.itemCount}{" "}
            {bill.itemCount === 1 ? "item" : "items"}
            {bill.payment.duePaise > 0 && bill.status !== "cancelled"
              ? ` · ${formatPaise(bill.payment.duePaise)} due`
              : ""}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <p className="font-bold tabular-nums">{formatPaise(bill.grandTotalPaise)}</p>
          <ChevronRight
            aria-hidden="true"
            className="size-5 text-muted-foreground transition group-hover:translate-x-0.5"
          />
        </div>
      </Link>
    </li>
  );
}
