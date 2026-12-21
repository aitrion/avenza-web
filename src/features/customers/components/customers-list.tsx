"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronRight, UserPlus, Users } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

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
import { customerHref } from "@/features/billing/links";
import { useActiveMembership } from "@/hooks/use-active-membership";
import { useListParams } from "@/hooks/use-list-params";
import { formatShortDate } from "@/lib/format/date";
import { formatPaise } from "@/lib/format/money";

import { customerQueries } from "../queries";
import {
  CUSTOMER_BALANCE_FILTERS,
  CUSTOMER_SORT_LABELS,
  CUSTOMER_SORTS,
  formatPhone,
  type CustomerBalanceFilter,
  type CustomerSort,
  type ShopCustomer,
} from "../schemas";
import { AvenzaAccountBadge, KhataBalanceText } from "./customer-bits";
import { CustomerFormDialog } from "./customer-form-dialog";

const BALANCE_TABS = [
  { value: "all", label: "All customers" },
  { value: "balance", label: "With balance" },
] as const satisfies readonly { value: CustomerBalanceFilter; label: string }[];

/** /business/[shopId]/customers: the shop's customers (customer.view). */
export function CustomersList({ shopId }: { shopId: string }) {
  const router = useRouter();
  const { membership, memberships } = useActiveMembership();
  const canView = hasPermission(membership, PERMISSIONS.customerView);
  const canCreate = hasPermission(membership, PERMISSIONS.customerCreate);
  const [adding, setAdding] = useState(false);
  const { params, setParams } = useListParams(
    { q: "", balance: "all" as CustomerBalanceFilter, sort: "name" as CustomerSort },
    { balance: CUSTOMER_BALANCE_FILTERS, sort: CUSTOMER_SORTS },
  );
  const customers = useQuery({ ...customerQueries.list(shopId, params), enabled: canView });

  if (memberships === undefined) return <LoadingState label="Loading shop…" rows={6} />;
  if (!membership || !canView) {
    return (
      <PermissionDeniedState
        title="You can't see this shop's customers"
        action={
          <Button asChild variant="outline">
            <Link href={`/business/${shopId}` as Route}>Back to the dashboard</Link>
          </Button>
        }
      />
    );
  }

  const filtered = params.q !== "" || params.balance !== "all";
  const addButton = canCreate ? (
    <Button type="button" onClick={() => setAdding(true)}>
      <UserPlus aria-hidden="true" />
      Add customer
    </Button>
  ) : null;

  return (
    <div className="space-y-5">
      <PageHeader
        icon={Users}
        title="Customers"
        description="People you bill: their purchases and khata balances."
        actions={addButton}
      />
      <SearchBar
        key={params.q}
        label="Search customers"
        placeholder="Name or phone"
        defaultValue={params.q}
        onSearch={(q) => setParams({ q })}
        filters={
          <>
            <label htmlFor="customer-sort" className="sr-only">
              Sort customers
            </label>
            <select
              id="customer-sort"
              value={params.sort}
              onChange={(event) => setParams({ sort: event.target.value as CustomerSort })}
              className={filterSelectClass}
            >
              {CUSTOMER_SORTS.map((sort) => (
                <option key={sort} value={sort}>
                  {CUSTOMER_SORT_LABELS[sort]}
                </option>
              ))}
            </select>
          </>
        }
      />
      <FilterTabs
        label="Filter customers by balance"
        tabs={BALANCE_TABS}
        value={params.balance}
        onChange={(balance) => setParams({ balance })}
      />

      <QueryState
        query={customers}
        errorTitle="We couldn't load customers"
        loading={<LoadingState label="Loading customers…" rows={6} />}
        isEmpty={(page) => page.data.length === 0}
        empty={
          <EmptyState
            icon={Users}
            title={filtered ? "No customers match" : "No customers yet"}
            description={
              filtered
                ? "Try another search or filter."
                : "Customers are added from the bill page or here."
            }
            action={
              filtered ? (
                <Button variant="outline" onClick={() => setParams({ q: "", balance: "all" })}>
                  Clear filters
                </Button>
              ) : (
                addButton
              )
            }
          />
        }
      >
        {(page) => (
          <div
            className="space-y-4"
            style={{ opacity: customers.isPlaceholderData ? 0.6 : 1 }}
            aria-busy={customers.isPlaceholderData || undefined}
          >
            <ListMetaBar
              meta={page.meta}
              itemLabel="customers"
              onPageSizeChange={(pageSize) => setParams({ pageSize })}
            />
            <MobileList label="Customers">
              {page.data.map((customer) => (
                <CustomerCard key={customer.id} shopId={shopId} customer={customer} />
              ))}
            </MobileList>
            <DesktopTable>
              <table>
                <caption className="sr-only">Customers</caption>
                <thead>
                  <tr>
                    <th scope="col">Customer</th>
                    <th scope="col">Phone</th>
                    <th scope="col" className="text-right">
                      Bills
                    </th>
                    <th scope="col" className="text-right">
                      Total billed
                    </th>
                    <th scope="col">Last purchase</th>
                    <th scope="col">Khata</th>
                    <th scope="col">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {page.data.map((customer) => (
                    <tr key={customer.id}>
                      <td>
                        <Link
                          href={customerHref(shopId, customer.id)}
                          className="font-semibold text-foreground hover:text-primary-dark"
                        >
                          {customer.name}
                        </Link>
                        {customer.hasAvenzaAccount ? (
                          <div className="mt-1">
                            <AvenzaAccountBadge />
                          </div>
                        ) : null}
                      </td>
                      <td className="text-muted-foreground">
                        {formatPhone(customer.phone) || "—"}
                      </td>
                      <td className="text-right tabular-nums">
                        {customer.stats.billCount.toLocaleString("en-IN")}
                      </td>
                      <td className="text-right tabular-nums">
                        {formatPaise(customer.stats.totalBilledPaise)}
                      </td>
                      <td className="text-muted-foreground">
                        {customer.stats.lastPurchaseAt
                          ? formatShortDate(customer.stats.lastPurchaseAt)
                          : "—"}
                      </td>
                      <td>
                        <KhataBalanceText balancePaise={customer.khataBalancePaise} />
                      </td>
                      <td className="text-right">
                        <Link
                          href={customerHref(shopId, customer.id)}
                          className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-primary-dark hover:bg-accent"
                        >
                          View <ChevronRight aria-hidden="true" className="size-4" />
                          <span className="sr-only">{customer.name}</span>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </DesktopTable>
            <Pagination
              label="Customers pages"
              page={page.meta.page}
              totalPages={page.meta.totalPages}
              onPageChange={(next) => setParams({ page: next })}
            />
          </div>
        )}
      </QueryState>

      {canCreate ? (
        <CustomerFormDialog
          shopId={shopId}
          mode="create"
          open={adding}
          onOpenChange={setAdding}
          onSaved={(customer) => router.push(customerHref(shopId, customer.id))}
        />
      ) : null}
    </div>
  );
}

function CustomerCard({ shopId, customer }: { shopId: string; customer: ShopCustomer }) {
  return (
    <MobileCard
      title={customer.name}
      subtitle={formatPhone(customer.phone) || undefined}
      badge={customer.hasAvenzaAccount ? <AvenzaAccountBadge /> : undefined}
      actions={
        <Link href={customerHref(shopId, customer.id)} className={`${cardActionClass} flex-1`}>
          View <span className="sr-only">{customer.name}</span>
        </Link>
      }
    >
      <CardDetail label="Khata">
        <KhataBalanceText balancePaise={customer.khataBalancePaise} />
      </CardDetail>
      <CardDetail label="Bills">{customer.stats.billCount.toLocaleString("en-IN")}</CardDetail>
      <CardDetail label="Total billed">{formatPaise(customer.stats.totalBilledPaise)}</CardDetail>
      <CardDetail label="Last purchase">
        {customer.stats.lastPurchaseAt ? formatShortDate(customer.stats.lastPurchaseAt) : "—"}
      </CardDetail>
    </MobileCard>
  );
}
