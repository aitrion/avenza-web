"use client";

import { useQuery } from "@tanstack/react-query";
import { BookOpenCheck, FilePlus2, HandCoins, ReceiptText, Wallet } from "lucide-react";
import { useState } from "react";

import { KpiTile } from "@/components/dashboard";
import { Pagination } from "@/components/data/pagination";
import { EmptyState, LoadingState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { formatPaise } from "@/lib/format/money";
import { cn } from "@/lib/utils";

import { khataQueries } from "../queries";
import type { KhataAccount, KhataEntry } from "../schemas";
import { AddDebitDialog } from "./add-debit-dialog";
import { KhataLedger } from "./khata-ledger";
import { RecordPaymentDialog } from "./record-payment-dialog";
import { ReverseEntryDialog } from "./reverse-entry-dialog";

const PAGE_SIZE = 20;

interface CustomerKhataProps {
  shopId: string;
  customerId: string;
  /** khata.manage: record payments, add credit, reverse entries (owner, V1 plan §3). */
  canManage: boolean;
}

/**
 * One customer's khata: balance summary, owner actions and the ledger. Used on
 * the khata page and in the customer profile. Employees see it read-only.
 */
export function CustomerKhata({ shopId, customerId, canManage }: CustomerKhataProps) {
  const [page, setPage] = useState(1);
  const khata = useQuery(khataQueries.customer(shopId, customerId, { page, pageSize: PAGE_SIZE }));
  const [dialog, setDialog] = useState<"payment" | "debit" | null>(null);
  const [reversing, setReversing] = useState<KhataEntry | null>(null);

  return (
    <QueryState
      query={khata}
      errorTitle="We couldn't load the khata"
      loading={<LoadingState label="Loading khata…" rows={4} />}
    >
      {({ data, meta }) => (
        <div className="space-y-4">
          <KhataBalanceSummary account={data.account} />
          {canManage ? (
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={() => setDialog("payment")}>
                <HandCoins aria-hidden="true" />
                Record payment
              </Button>
              <Button type="button" variant="outline" onClick={() => setDialog("debit")}>
                <FilePlus2 aria-hidden="true" />
                Add credit
              </Button>
            </div>
          ) : null}

          {data.entries.length === 0 ? (
            <EmptyState
              icon={BookOpenCheck}
              title="No khata entries yet"
              description="Bills with an amount due, credit and payments appear here."
            />
          ) : (
            <div
              className="space-y-4"
              style={{ opacity: khata.isPlaceholderData ? 0.6 : 1 }}
              aria-busy={khata.isPlaceholderData || undefined}
            >
              <KhataLedger
                shopId={shopId}
                entries={data.entries}
                onReverse={canManage ? setReversing : undefined}
              />
              <Pagination
                label="Khata pages"
                page={meta.page}
                totalPages={meta.totalPages}
                onPageChange={setPage}
              />
            </div>
          )}

          {canManage ? (
            <>
              <RecordPaymentDialog
                shopId={shopId}
                customerId={customerId}
                customerName={data.account.customerName}
                balancePaise={data.account.balancePaise}
                open={dialog === "payment"}
                onOpenChange={(open) => setDialog(open ? "payment" : null)}
              />
              <AddDebitDialog
                shopId={shopId}
                customerId={customerId}
                customerName={data.account.customerName}
                open={dialog === "debit"}
                onOpenChange={(open) => setDialog(open ? "debit" : null)}
              />
              <ReverseEntryDialog
                shopId={shopId}
                entry={reversing}
                onOpenChange={(open) => (open ? undefined : setReversing(null))}
              />
            </>
          ) : null}
        </div>
      )}
    </QueryState>
  );
}

/** Balance due (big), with total credit given and total paid (jai-mata-di KhataSummary). */
export function KhataBalanceSummary({ account }: { account: KhataAccount }) {
  const due = account.balancePaise > 0;
  const advance = account.balancePaise < 0;
  const paidShare =
    account.totalDebitPaise > 0
      ? Math.min(100, Math.round((account.totalPaidPaise / account.totalDebitPaise) * 100))
      : 0;
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-[1.4fr_1fr_1fr]">
      <div
        className={cn(
          "relative col-span-2 overflow-hidden rounded-3xl p-5 text-white shadow-lg sm:p-6 xl:col-span-1",
          due
            ? "bg-linear-to-br from-rose-600 to-red-700"
            : "bg-linear-to-br from-emerald-600 to-teal-700",
        )}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 -right-10 size-40 rounded-full bg-white/10"
        />
        <p className="relative flex items-center gap-2 text-sm font-medium text-white">
          <Wallet aria-hidden="true" className="size-4" />
          {advance ? "Paid in advance" : due ? "Balance due" : "Balance"}
        </p>
        <p
          className="relative mt-2 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl"
          data-testid="khata-balance"
        >
          {formatPaise(Math.abs(account.balancePaise))}
        </p>
        <p className="relative mt-1 text-sm text-white">
          {due ? "Still to pay" : advance ? "More paid than owed" : "All paid up"}
        </p>
        {account.totalDebitPaise > 0 ? (
          <div className="relative mt-4">
            <div className="h-2 overflow-hidden rounded-full bg-white/25">
              <div className="h-full rounded-full bg-white" style={{ width: `${paidShare}%` }} />
            </div>
            <p className="mt-1.5 text-xs text-white">{paidShare}% of credit paid back</p>
          </div>
        ) : null}
      </div>
      <KpiTile
        tone="sky"
        label="Total credit"
        value={formatPaise(account.totalDebitPaise)}
        icon={ReceiptText}
      />
      <KpiTile
        tone="emerald"
        label="Total paid"
        value={formatPaise(account.totalPaidPaise)}
        icon={HandCoins}
      />
    </div>
  );
}
