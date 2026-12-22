"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Package, Store } from "lucide-react";
import Link from "next/link";

import { FilterTabs } from "@/components/data/filter-tabs";
import { ListMetaBar, Pagination } from "@/components/data/pagination";
import { EmptyState, LoadingState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { myOrderHref } from "@/features/account/links";
import { shopsHref } from "@/features/marketplace/links";
import { useListParams } from "@/hooks/use-list-params";
import { formatDateTime } from "@/lib/format/date";
import { formatPaise } from "@/lib/format/money";

import { orderQueries } from "../queries";
import {
  fulfilmentLabel,
  orderStatusLabel,
  paymentModeLabel,
  type MyOrderListParams,
  type Order,
  type OrderStatus,
} from "../schemas";
import { itemCountLabel, OrderPaymentBadge, OrderStatusBadge } from "./order-bits";

const STATUS_TABS = [
  "all",
  "placed",
  "accepted",
  "preparing",
  "ready",
  "completed",
  "cancelled",
] as const satisfies readonly ("all" | OrderStatus)[];

/** /account/orders: the customer's online orders, newest first. */
export function MyOrdersList() {
  const { params, setParams } = useListParams(
    { status: "all" as MyOrderListParams["status"] },
    { status: STATUS_TABS },
  );
  const orders = useQuery(orderQueries.myList(params));

  return (
    <div className="space-y-4">
      <FilterTabs
        label="Filter orders by status"
        tabs={STATUS_TABS.map((value) => ({
          value,
          label: value === "all" ? "All" : orderStatusLabel(value),
        }))}
        value={params.status}
        onChange={(status) => setParams({ status })}
      />
      <QueryState
        query={orders}
        errorTitle="We couldn't load your orders"
        loading={<LoadingState label="Loading your orders…" rows={4} />}
      >
        {({ data, meta }) =>
          data.length === 0 ? (
            <EmptyState
              icon={Package}
              title={params.status === "all" ? "No orders yet" : "No orders with this status"}
              description={
                params.status === "all"
                  ? "Order from a shop near you and pick it up when it's ready."
                  : "Try another status, or see all your orders."
              }
              action={
                params.status === "all" ? (
                  <Button asChild>
                    <Link href={shopsHref}>
                      <Store aria-hidden="true" />
                      Find shops
                    </Link>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setParams({ status: "all" })}
                  >
                    Show all orders
                  </Button>
                )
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
              <ul aria-label="Orders" className="space-y-3">
                {data.map((order) => (
                  <MyOrderCard key={order.id} order={order} />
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

/** One order as a tappable card (the whole card is the link). */
export function MyOrderCard({ order }: { order: Order }) {
  return (
    <li>
      <Link
        href={myOrderHref(order.id)}
        aria-label={`Order ${order.orderNumber} from ${order.shopName}, ${orderStatusLabel(order.status)}, ${formatPaise(order.totals.grandTotalPaise)}`}
        className="group flex items-center gap-3 card-surface p-4 transition hover:shadow-md focus-visible:ring-4 focus-visible:ring-primary/20 focus-visible:outline-none"
      >
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-foreground">{order.orderNumber}</p>
            <OrderStatusBadge status={order.status} />
          </div>
          <p className="truncate text-sm text-slate-700">{order.shopName}</p>
          <p className="text-xs text-muted-foreground">
            {formatDateTime(order.createdAt)} · {itemCountLabel(order.items)} ·{" "}
            {fulfilmentLabel(order.fulfilment)}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-muted-foreground">{paymentModeLabel(order.payment.mode)}</span>
            <OrderPaymentBadge status={order.payment.status} />
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <p className="font-bold tabular-nums">{formatPaise(order.totals.grandTotalPaise)}</p>
          <ChevronRight
            aria-hidden="true"
            className="size-5 text-muted-foreground transition group-hover:translate-x-0.5"
          />
        </div>
      </Link>
    </li>
  );
}
