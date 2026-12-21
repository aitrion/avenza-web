"use client";

import { useQuery } from "@tanstack/react-query";
import { BookOpenCheck, ChevronRight, HandCoins, IndianRupee, Users } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { KpiTile } from "@/components/dashboard";
import { FilterTabs } from "@/components/data/filter-tabs";
import {
  CardDetail,
  cardActionClass,
  DesktopTable,
  MobileCard,
  MobileList,
} from "@/components/data/mobile-list";
import { ListMetaBar, Pagination } from "@/components/data/pagination";
import { filterSelectClass, SearchBar } from "@/components/data/search-bar";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState, LoadingState, PermissionDeniedState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { hasPermission, PERMISSIONS } from "@/features/auth/permissions";
import { customerKhataHref } from "@/features/billing/links";
import { KhataBalanceText } from "@/features/customers/components/customer-bits";
import { formatPhone } from "@/features/customers/schemas";
import { useActiveMembership } from "@/hooks/use-active-membership";
import { useListParams } from "@/hooks/use-list-params";
import { formatRelativeTime } from "@/lib/format/date";
import { formatPaise } from "@/lib/format/money";

import { khataQueries } from "../queries";
import {
  KHATA_PENDING_FILTERS,
  KHATA_SORT_LABELS,
  KHATA_SORTS,
  type KhataAccount,
  type KhataPendingFilter,
  type KhataSort,
} from "../schemas";

const SHOW_TABS = [
  { value: "pending", label: "With balance" },
  { value: "all", label: "All accounts" },
] as const satisfies readonly { value: KhataPendingFilter; label: string }[];

/**
 * /business/[shopId]/khata: shop-wide pending amounts and the customer
 * accounts (khata.view). Payments and credit are recorded on an account page
 * by the owner (khata.manage).
 */
export function KhataOverview({ shopId }: { shopId: string }) {
  const { membership, memberships } = useActiveMembership();
  const canView = hasPermission(membership, PERMISSIONS.khataView);
  const { params, setParams } = useListParams(
    { q: "", show: "pending" as KhataPendingFilter, sort: "-balance" as KhataSort },
    { show: KHATA_PENDING_FILTERS, sort: KHATA_SORTS },
  );
  const summary = useQuery({ ...khataQueries.summary(shopId), enabled: canView });
  const accounts = useQuery({ ...khataQueries.list(shopId, params), enabled: canView });

  if (memberships === undefined) return <LoadingState label="Loading shop…" rows={6} />;
  if (!membership || !canView) {
    return (
      <PermissionDeniedState
        title="You can't see this shop's khata"
        action={
          <Button asChild variant="outline">
            <Link href={`/business/${shopId}` as Route}>Back to the dashboard</Link>
          </Button>
        }
      />
    );
  }

  const filtered = params.q !== "" || params.show !== "pending";

  return (
    <div className="space-y-5">
      <PageHeader
        icon={BookOpenCheck}
        title="Khata"
        description="Customer credit: what is owed to the shop and what has been paid."
      />

      <section
        aria-label="Khata summary"
        className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3"
      >
        <KpiTile
          tone="rose"
          label="Total pending"
          icon={IndianRupee}
          value={summary.data ? formatPaise(summary.data.totalPendingPaise) : "—"}
        />
        <KpiTile
          tone="amber"
          label="Customers with due"
          icon={Users}
          value={summary.data ? summary.data.customersWithDue.toLocaleString("en-IN") : "—"}
        />
        <KpiTile
          tone="emerald"
          label="Collected this month"
          icon={HandCoins}
          className="col-span-2 md:col-span-1"
          value={summary.data ? formatPaise(summary.data.collectedThisMonthPaise) : "—"}
        />
      </section>

      <SearchBar
        key={params.q}
        label="Search khata accounts"
        placeholder="Customer name or phone"
        defaultValue={params.q}
        onSearch={(q) => setParams({ q })}
        filters={
          <>
            <label htmlFor="khata-sort" className="sr-only">
              Sort accounts
            </label>
            <select
              id="khata-sort"
              value={params.sort}
              onChange={(event) => setParams({ sort: event.target.value as KhataSort })}
              className={filterSelectClass}
            >
              {KHATA_SORTS.map((sort) => (
                <option key={sort} value={sort}>
                  {KHATA_SORT_LABELS[sort]}
                </option>
              ))}
            </select>
          </>
        }
      />
      <FilterTabs
        label="Which accounts to show"
        tabs={SHOW_TABS}
        value={params.show}
        onChange={(show) => setParams({ show })}
      />

      <QueryState
        query={accounts}
        errorTitle="We couldn't load khata accounts"
        loading={<LoadingState label="Loading khata…" rows={6} />}
        isEmpty={(page) => page.data.length === 0}
        empty={
          <EmptyState
            icon={BookOpenCheck}
            title={filtered ? "No accounts match" : "Nobody owes the shop anything"}
            description={
              filtered
                ? "Try another search, or show all accounts."
                : "Bills with an amount due and credit given appear here."
            }
            action={
              filtered ? (
                <Button variant="outline" onClick={() => setParams({ q: "", show: "pending" })}>
                  Clear filters
                </Button>
              ) : null
            }
          />
        }
      >
        {(page) => (
          <div
            className="space-y-4"
            style={{ opacity: accounts.isPlaceholderData ? 0.6 : 1 }}
            aria-busy={accounts.isPlaceholderData || undefined}
          >
            <ListMetaBar
              meta={page.meta}
              itemLabel="accounts"
              onPageSizeChange={(pageSize) => setParams({ pageSize })}
            />
            <MobileList label="Khata accounts">
              {page.data.map((account) => (
                <AccountCard key={account.shopCustomerId} shopId={shopId} account={account} />
              ))}
            </MobileList>
            <DesktopTable>
              <table>
                <caption className="sr-only">Khata accounts</caption>
                <thead>
                  <tr>
                    <th scope="col">Customer</th>
                    <th scope="col">Phone</th>
                    <th scope="col" className="text-right">
                      Credit
                    </th>
                    <th scope="col" className="text-right">
                      Paid
                    </th>
                    <th scope="col">Balance</th>
                    <th scope="col">Last entry</th>
                    <th scope="col">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {page.data.map((account) => (
                    <tr key={account.shopCustomerId}>
                      <td>
                        <Link
                          href={customerKhataHref(shopId, account.shopCustomerId)}
                          className="font-semibold text-foreground hover:text-primary-dark"
                        >
                          {account.customerName}
                        </Link>
                      </td>
                      <td className="text-muted-foreground">{formatPhone(account.phone) || "—"}</td>
                      <td className="text-right tabular-nums">
                        {formatPaise(account.totalDebitPaise)}
                      </td>
                      <td className="text-right tabular-nums">
                        {formatPaise(account.totalPaidPaise)}
                      </td>
                      <td>
                        <KhataBalanceText balancePaise={account.balancePaise} />
                      </td>
                      <td className="text-muted-foreground">
                        {account.lastEntryAt ? formatRelativeTime(account.lastEntryAt) : "—"}
                      </td>
                      <td className="text-right">
                        <Link
                          href={customerKhataHref(shopId, account.shopCustomerId)}
                          className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-primary-dark hover:bg-accent"
                        >
                          Ledger <ChevronRight aria-hidden="true" className="size-4" />
                          <span className="sr-only">for {account.customerName}</span>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </DesktopTable>
            <Pagination
              label="Khata pages"
              page={page.meta.page}
              totalPages={page.meta.totalPages}
              onPageChange={(next) => setParams({ page: next })}
            />
          </div>
        )}
      </QueryState>
    </div>
  );
}

function AccountCard({ shopId, account }: { shopId: string; account: KhataAccount }) {
  return (
    <MobileCard
      title={account.customerName}
      subtitle={formatPhone(account.phone) || undefined}
      badge={<KhataBalanceText balancePaise={account.balancePaise} className="text-sm" />}
      actions={
        <Link
          href={customerKhataHref(shopId, account.shopCustomerId)}
          className={`${cardActionClass} flex-1`}
        >
          Open ledger <span className="sr-only">for {account.customerName}</span>
        </Link>
      }
    >
      <CardDetail label="Credit">{formatPaise(account.totalDebitPaise)}</CardDetail>
      <CardDetail label="Paid">{formatPaise(account.totalPaidPaise)}</CardDetail>
      <CardDetail label="Last entry" wide>
        {account.lastEntryAt ? formatRelativeTime(account.lastEntryAt) : "—"}
      </CardDetail>
    </MobileCard>
  );
}
