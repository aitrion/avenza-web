"use client";

import { useQuery } from "@tanstack/react-query";
import { BookOpenCheck, ChevronRight, Wallet } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { BackLink } from "@/components/layout/back-link";
import { PageHeader } from "@/components/layout/page-header";
import { Pagination } from "@/components/data/pagination";
import { StatusBadge } from "@/components/data/status-badge";
import { EmptyState, LoadingState, QueryState } from "@/components/states";
import { KhataBalanceSummary } from "@/features/khata/components/customer-khata";
import { KhataLedger } from "@/features/khata/components/khata-ledger";
import { formatShortDate } from "@/lib/format/date";
import { formatPaise } from "@/lib/format/money";
import { cn } from "@/lib/utils";

import { myBillHref, myKhataHref, myShopKhataHref } from "../links";
import { accountQueries } from "../queries";
import type { MyKhataShop } from "../schemas";

const PAGE_SIZE = 20;

/** /account/khata: what the customer owes each shop (read-only, D13). */
export function MyKhataOverview() {
  const khata = useQuery(accountQueries.khata());
  return (
    <QueryState
      query={khata}
      errorTitle="We couldn't load your khata"
      loading={<LoadingState label="Loading your khata…" rows={4} />}
    >
      {(data) =>
        data.shops.length === 0 ? (
          <EmptyState
            icon={BookOpenCheck}
            title="No khata yet"
            description="When a shop gives you credit on a bill, the balance shows up here."
          />
        ) : (
          <div className="space-y-4">
            <div
              className={cn(
                "flex items-center gap-4 rounded-3xl p-5 text-white shadow-lg sm:p-6",
                data.totalPendingPaise > 0
                  ? "bg-linear-to-br from-rose-600 to-red-700"
                  : "bg-linear-to-br from-emerald-600 to-teal-700",
              )}
            >
              <Wallet aria-hidden="true" className="size-8 shrink-0" />
              <div>
                <p className="text-sm font-medium">
                  {data.totalPendingPaise > 0 ? "Total due across shops" : "Nothing due"}
                </p>
                <p
                  className="text-3xl font-bold tracking-tight tabular-nums"
                  data-testid="khata-total"
                >
                  {formatPaise(Math.max(0, data.totalPendingPaise))}
                </p>
              </div>
            </div>
            <ul aria-label="Khata by shop" className="space-y-3">
              {data.shops.map((shop) => (
                <KhataShopCard key={shop.shopId} shop={shop} />
              ))}
            </ul>
          </div>
        )
      }
    </QueryState>
  );
}

function balanceText(balancePaise: number): string {
  if (balancePaise > 0) return `${formatPaise(balancePaise)} due`;
  if (balancePaise < 0) return `${formatPaise(-balancePaise)} paid in advance`;
  return "All paid up";
}

function KhataShopCard({ shop }: { shop: MyKhataShop }) {
  return (
    <li>
      <Link
        href={myShopKhataHref(shop.shopId)}
        aria-label={`${shop.shopName}: ${balanceText(shop.balancePaise)}`}
        className="group flex items-center gap-3 card-surface p-4 transition hover:shadow-md focus-visible:ring-4 focus-visible:ring-primary/20 focus-visible:outline-none"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-800">
          <BookOpenCheck aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-foreground">{shop.shopName}</p>
          <p className="text-xs text-muted-foreground">
            {shop.lastEntryAt ? `Last entry ${formatShortDate(shop.lastEntryAt)}` : "No entries"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {shop.balancePaise > 0 ? (
            <StatusBadge tone="danger">{balanceText(shop.balancePaise)}</StatusBadge>
          ) : (
            <StatusBadge tone="success">{balanceText(shop.balancePaise)}</StatusBadge>
          )}
          <ChevronRight
            aria-hidden="true"
            className="size-5 text-muted-foreground transition group-hover:translate-x-0.5"
          />
        </div>
      </Link>
    </li>
  );
}

/** /account/khata/[shopId]: the customer's ledger with one shop, read-only. */
export function MyShopKhata({ shopId }: { shopId: string }) {
  const [page, setPage] = useState(1);
  const khata = useQuery(accountQueries.shopKhata(shopId, { page, pageSize: PAGE_SIZE }));
  const overview = useQuery(accountQueries.khata());
  const shopName = overview.data?.shops.find((shop) => shop.shopId === shopId)?.shopName;

  return (
    <div className="space-y-5">
      <BackLink href={myKhataHref}>All shops</BackLink>
      <PageHeader
        icon={BookOpenCheck}
        title={shopName ?? "Khata"}
        description="Your credit and payments with this shop. Only the shop can record entries."
      />
      <QueryState
        query={khata}
        errorTitle="We couldn't load this khata"
        loading={<LoadingState label="Loading khata…" rows={4} />}
      >
        {({ data, meta }) => (
          <div className="space-y-4">
            <KhataBalanceSummary account={data.account} />
            {data.entries.length === 0 ? (
              <EmptyState
                icon={BookOpenCheck}
                title="No khata entries yet"
                description="Bills with an amount due and your payments appear here."
              />
            ) : (
              <div
                className="space-y-4"
                style={{ opacity: khata.isPlaceholderData ? 0.6 : 1 }}
                aria-busy={khata.isPlaceholderData || undefined}
              >
                <KhataLedger shopId={shopId} entries={data.entries} billLink={myBillHref} />
                <Pagination
                  label="Khata pages"
                  page={meta.page}
                  totalPages={meta.totalPages}
                  onPageChange={setPage}
                />
              </div>
            )}
          </div>
        )}
      </QueryState>
    </div>
  );
}
