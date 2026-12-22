"use client";

import { useQuery } from "@tanstack/react-query";
import { ClipboardList, Settings } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { FilterTabs } from "@/components/data/filter-tabs";
import { ListMetaBar, Pagination } from "@/components/data/pagination";
import { SearchBar } from "@/components/data/search-bar";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState, LoadingState, PermissionDeniedState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { hasPermission, PERMISSIONS } from "@/features/auth/permissions";
import { useActiveMembership } from "@/hooks/use-active-membership";
import { useListParams } from "@/hooks/use-list-params";
import { cn } from "@/lib/utils";

import { orderQueries } from "../queries";
import {
  orderStatusLabel,
  SHOP_ORDER_STATUS_FILTERS,
  type OrderCounts,
  type ShopOrderStatusFilter,
} from "../schemas";
import { ShopOrderCard } from "./shop-order-card";

function tabLabel(status: ShopOrderStatusFilter): string {
  if (status === "all") return "All";
  if (status === "placed") return "New";
  return orderStatusLabel(status);
}

/**
 * /business/[shopId]/orders (order.view): the online order queue with status
 * tabs and counts from the server, search by order number or customer, and
 * the order actions for order.manage. Refetches every 30 s and on focus.
 */
export function ShopOrdersPage({ shopId }: { shopId: string }) {
  const { membership, memberships } = useActiveMembership();
  const canView = hasPermission(membership, PERMISSIONS.orderView);
  const canManage = hasPermission(membership, PERMISSIONS.orderManage);
  const { params, setParams } = useListParams(
    { status: "all" as ShopOrderStatusFilter, q: "" },
    { status: SHOP_ORDER_STATUS_FILTERS },
  );
  const orders = useQuery({ ...orderQueries.shopList(shopId, params), enabled: canView });

  if (memberships === undefined) return <LoadingState label="Loading shop…" rows={6} />;
  if (!membership || !canView) {
    return (
      <PermissionDeniedState
        title="You can't see this shop's online orders"
        description="Ask the shop owner to turn on “View online orders” for you."
        action={
          <Button asChild variant="outline">
            <Link href={`/business/${shopId}` as Route}>Back to the dashboard</Link>
          </Button>
        }
      />
    );
  }

  const counts: OrderCounts | undefined = orders.data?.summary;

  return (
    <div className="space-y-5">
      <PageHeader
        icon={ClipboardList}
        title="Online orders"
        description={
          canManage
            ? "Accept, prepare and hand over orders. Confirm UPI and bank payments after checking your account."
            : "Orders customers placed on AVENZA. You can view them; ask the owner to let you manage them."
        }
      />
      <FilterTabs
        label="Filter orders by status"
        tabs={SHOP_ORDER_STATUS_FILTERS.map((value) => ({
          value,
          label: tabLabel(value),
          ...(value !== "all" && counts
            ? {
                suffix: (
                  <>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "rounded-full px-1.5 text-xs tabular-nums",
                        params.status === value ? "bg-white/25" : "bg-slate-100",
                      )}
                    >
                      {counts[value]}
                    </span>
                    <span className="sr-only">{` ${counts[value]} orders`}</span>
                  </>
                ),
              }
            : {}),
        }))}
        value={params.status}
        onChange={(status) => setParams({ status })}
      />
      <SearchBar
        key={params.q}
        label="Search by order number or customer"
        placeholder="Order number, customer name or phone"
        defaultValue={params.q}
        onSearch={(q) => setParams({ q })}
      />
      <QueryState
        query={orders}
        errorTitle="We couldn't load the orders"
        loading={<LoadingState label="Loading orders…" rows={4} />}
      >
        {({ data, meta }) =>
          data.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title={
                params.q
                  ? "No orders match your search"
                  : params.status === "placed"
                    ? "No new orders"
                    : params.status === "all"
                      ? "No online orders yet"
                      : `No ${tabLabel(params.status).toLowerCase()} orders`
              }
              description={
                params.q
                  ? "Check the order number or try the customer's name or phone."
                  : "New orders appear here on their own. Customers order when your shop is visible on the AVENZA marketplace."
              }
              action={
                params.status === "all" &&
                !params.q &&
                hasPermission(membership, PERMISSIONS.shopView) ? (
                  <Button asChild variant="outline">
                    <Link href={`/business/${shopId}/settings` as Route}>
                      <Settings aria-hidden="true" />
                      Marketplace settings
                    </Link>
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div
              className="space-y-4"
              style={{ opacity: orders.isPlaceholderData ? 0.6 : 1 }}
              aria-busy={orders.isPlaceholderData || undefined}
            >
              <ListMetaBar
                meta={meta}
                itemLabel="orders"
                onPageSizeChange={(pageSize) => setParams({ pageSize })}
              />
              <ul aria-label="Orders" className="space-y-4">
                {data.map((order) => (
                  <ShopOrderCard
                    key={order.id}
                    shopId={shopId}
                    order={order}
                    canManage={canManage}
                  />
                ))}
              </ul>
              <Pagination
                label="Order pages"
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
