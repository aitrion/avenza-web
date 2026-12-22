import { Boxes, CheckCircle2, ClipboardList, PackageX, TriangleAlert } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { BarChart, type BarPoint } from "@/components/charts/bar-chart";
import { CardTitle, DashCard } from "@/components/dashboard";
import { Avatar } from "@/components/data/avatar";
import { StatusBadge, type StatusTone } from "@/components/data/status-badge";
import { EmptyState } from "@/components/states";
import { customerHref } from "@/features/billing/links";
import { formatPhone } from "@/features/customers/schemas";
import { formatIsoDateWith, formatRelativeTime, todayIsoDate } from "@/lib/format/date";
import { formatPaise } from "@/lib/format/money";
import { cn } from "@/lib/utils";
import { shopOrdersHref } from "@/features/orders/links";

import {
  ORDER_STATUSES,
  percentChange,
  type DailySales,
  type LowStockItem,
  type RecentOrder,
  type ShopDashboard,
  type TopCustomer,
  type TopProduct,
} from "../schemas";

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count.toLocaleString("en-IN")} ${count === 1 ? one : many}`;
}

/**
 * "▲ 12% vs last month": the direction is a glyph and a word, never colour
 * alone. Falls back to `fallback` when there is nothing to compare with.
 */
export function TrendChip({
  now,
  before,
  label,
  fallback,
  onDark = false,
}: {
  now: number;
  before: number;
  label: string;
  fallback?: string;
  onDark?: boolean;
}) {
  const change = percentChange(now, before);
  if (change === null) return fallback ? <span>{fallback}</span> : null;
  const up = change >= 0;
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span
        className={cn(
          "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold",
          onDark
            ? "bg-white/20 text-white"
            : up
              ? "bg-emerald-50 text-emerald-700"
              : "bg-red-50 text-red-700",
        )}
      >
        <span aria-hidden="true">{up ? "▲" : "▼"}</span>
        <span className="sr-only">{up ? "Up" : "Down"}</span> {Math.abs(change)}%
      </span>
      <span>{label}</span>
    </span>
  );
}

/** Chart points for daily sales; today's column is marked and labelled "Today". */
export function dailyPoints(daily: readonly DailySales[], today = todayIsoDate()): BarPoint[] {
  return daily.map((day) => ({
    key: day.date,
    value: day.salesPaise,
    label: formatIsoDateWith(day.date, { weekday: "short", day: "numeric", month: "short" }),
    tick:
      day.date === today
        ? "Today"
        : formatIsoDateWith(day.date, { day: "numeric", month: "short" }),
    detail: plural(day.billCount, "bill"),
    highlight: day.date === today,
  }));
}

export function SalesTrendCard({
  daily,
  title,
  hint,
  className,
  delay,
}: {
  daily: readonly DailySales[];
  title: string;
  hint: string;
  className?: string;
  delay?: number;
}) {
  return (
    <DashCard
      className={cn("flex flex-col", className)}
      delay={delay}
      aria-labelledby="sales-trend-title"
    >
      <CardTitle id="sales-trend-title" title={title} hint={hint} />
      <BarChart
        className="mt-5 flex-1"
        points={dailyPoints(daily)}
        formatValue={formatPaise}
        title={`${title}: sales per day`}
        periodHeader="Day"
        valueHeader="Sales"
        detailHeader="Bills"
        emptyText="No sales in these days yet."
      />
    </DashCard>
  );
}

interface RankRow {
  key: string;
  title: string;
  meta: string;
  amountPaise: number;
  href?: Route;
  avatar?: boolean;
}

const MEDALS = [
  "bg-amber-100 text-amber-800",
  "bg-slate-200 text-slate-700",
  "bg-orange-100 text-orange-800",
];

/** Ranked rows with a proportional bar (jai-mata-di `RankList`); the amount is always printed. */
export function RankList({ rows, label }: { rows: readonly RankRow[]; label: string }) {
  const max = Math.max(1, ...rows.map((row) => row.amountPaise));
  return (
    <ol className="mt-4 space-y-4" aria-label={label}>
      {rows.map((row, index) => (
        <li key={row.key} className="flex items-center gap-3">
          {row.avatar ? (
            <Avatar name={row.title} size="sm" />
          ) : (
            <span
              aria-hidden="true"
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold",
                MEDALS[index] ?? "bg-slate-100 text-slate-600",
              )}
            >
              {index + 1}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              {row.href ? (
                <Link
                  href={row.href}
                  className="truncate text-sm font-medium text-foreground hover:text-primary-dark hover:underline"
                >
                  {row.title}
                </Link>
              ) : (
                <p className="truncate text-sm font-medium text-foreground">{row.title}</p>
              )}
              <p className="shrink-0 text-sm font-semibold text-foreground tabular-nums">
                {formatPaise(row.amountPaise)}
              </p>
            </div>
            <div className="mt-1.5 flex items-center gap-2">
              <div
                aria-hidden="true"
                className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100"
              >
                <div
                  className="h-full rounded-full bg-linear-to-r from-primary to-primary-dark"
                  style={{ width: `${Math.max((row.amountPaise / max) * 100, 3)}%` }}
                />
              </div>
              <p className="shrink-0 text-[11px] text-muted-foreground">{row.meta}</p>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function TopProductsCard({
  shopId,
  products,
  delay,
}: {
  shopId: string;
  products: readonly TopProduct[];
  delay?: number;
}) {
  return (
    <DashCard delay={delay} aria-labelledby="top-products-title">
      <CardTitle
        id="top-products-title"
        title="Best-selling products"
        hint="This month, by value"
      />
      {products.length === 0 ? (
        <EmptyState
          compact
          className="mt-4"
          title="No sales this month"
          description="Your best sellers will show up here."
        />
      ) : (
        <RankList
          label="Best-selling products this month"
          rows={products.map((product) => ({
            key: product.productId,
            title: product.name,
            meta: `${product.quantity.toLocaleString("en-IN")} sold`,
            amountPaise: product.salesPaise,
            href: `/business/${shopId}/products/${product.productId}` as Route,
          }))}
        />
      )}
    </DashCard>
  );
}

export function TopCustomersCard({
  shopId,
  customers,
  delay,
}: {
  shopId: string;
  customers: readonly TopCustomer[];
  delay?: number;
}) {
  return (
    <DashCard delay={delay} aria-labelledby="top-customers-title">
      <CardTitle id="top-customers-title" title="Top customers" hint="This month, from bills" />
      {customers.length === 0 ? (
        <EmptyState
          compact
          className="mt-4"
          title="No customer bills this month"
          description="Your biggest customers will show up here."
        />
      ) : (
        <RankList
          label="Top customers this month"
          rows={customers.map((customer, index) => {
            const name = customer.name || formatPhone(customer.phone) || "Customer";
            return {
              key: customer.shopCustomerId ?? `${name}-${index}`,
              title: name,
              meta: plural(customer.billCount, "bill"),
              amountPaise: customer.salesPaise,
              avatar: true,
              ...(customer.shopCustomerId
                ? { href: customerHref(shopId, customer.shopCustomerId) }
                : {}),
            };
          })}
        />
      )}
    </DashCard>
  );
}

/** Stock summary and the products running low (≤5 from the server), linking to inventory. */
export function LowStockCard({
  shopId,
  stock,
  items,
  delay,
}: {
  shopId: string;
  stock: ShopDashboard["stock"];
  items: readonly LowStockItem[];
  delay?: number;
}) {
  const inventory = `/business/${shopId}/inventory` as Route;
  return (
    <DashCard delay={delay} aria-labelledby="low-stock-title">
      <CardTitle
        id="low-stock-title"
        title="Stock health"
        link={{ href: inventory, label: "Inventory" }}
      />
      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-slate-50 px-2 py-3">
          <dt className="text-[11px] font-medium text-muted-foreground">Products</dt>
          <dd className="text-lg font-bold tabular-nums">
            {stock.products.toLocaleString("en-IN")}
          </dd>
        </div>
        <div className="rounded-xl bg-amber-50 px-2 py-3 text-amber-800">
          <dt className="text-[11px] font-medium">Low</dt>
          <dd className="text-lg font-bold tabular-nums">
            {stock.lowStockCount.toLocaleString("en-IN")}
          </dd>
        </div>
        <div className="rounded-xl bg-red-50 px-2 py-3 text-red-700">
          <dt className="text-[11px] font-medium">Out</dt>
          <dd className="text-lg font-bold tabular-nums">
            {stock.outOfStockCount.toLocaleString("en-IN")}
          </dd>
        </div>
      </dl>
      <p className="mt-2 text-xs text-muted-foreground">
        {stock.totalUnits.toLocaleString("en-IN")} units in stock
      </p>
      {items.length === 0 ? (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-700">
          <CheckCircle2 aria-hidden="true" className="size-4" />
          Everything is well stocked
        </p>
      ) : (
        <>
          <p className="mt-4 px-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
            Needs restocking
          </p>
          <ul className="mt-1 space-y-1" aria-label="Products low on stock">
            {items.map((item) => (
              <li key={item.productId}>
                <Link
                  href={`/business/${shopId}/products/${item.productId}` as Route}
                  className="flex items-center justify-between gap-3 rounded-lg px-1 py-1.5 text-sm hover:bg-slate-50"
                >
                  <span className="min-w-0 truncate text-foreground">{item.name}</span>
                  {item.available <= 0 ? (
                    <StatusBadge tone="danger" icon={PackageX}>
                      Out
                    </StatusBadge>
                  ) : (
                    <StatusBadge tone="warning" icon={TriangleAlert}>
                      {item.available.toLocaleString("en-IN")} left
                    </StatusBadge>
                  )}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href={`${inventory}?stock=low` as Route}
            className="mt-2 inline-flex min-h-9 items-center gap-1 rounded-lg px-1 text-sm font-semibold text-primary-dark hover:underline"
          >
            <Boxes aria-hidden="true" className="size-4" />
            See all low stock
          </Link>
        </>
      )}
    </DashCard>
  );
}

const ORDER_STATUS_STYLE: Record<string, { label: string; tone: StatusTone; tile: string }> = {
  placed: { label: "New", tone: "warning", tile: "bg-amber-50 text-amber-800 ring-amber-100" },
  accepted: { label: "Accepted", tone: "info", tile: "bg-sky-50 text-sky-700 ring-sky-100" },
  preparing: {
    label: "Preparing",
    tone: "pending",
    tile: "bg-violet-50 text-violet-700 ring-violet-100",
  },
  ready: {
    label: "Ready",
    tone: "success",
    tile: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  },
  completed: { label: "Completed", tone: "success", tile: "" },
  rejected: { label: "Rejected", tone: "danger", tile: "" },
  cancelled: { label: "Cancelled", tone: "neutral", tile: "" },
  expired: { label: "Expired", tone: "neutral", tile: "" },
};

/**
 * Online orders (M6): today's open-order counts and the newest orders from the
 * dashboard, each linking into the order queue. Shown to members with
 * order.view.
 */
export function OrdersCard({
  shopId,
  orders,
  recentOrders,
  className,
  delay,
}: {
  shopId: string;
  orders: ShopDashboard["orders"];
  recentOrders: readonly RecentOrder[];
  className?: string;
  delay?: number;
}) {
  const queue = shopOrdersHref(shopId);
  const none = ORDER_STATUSES.every((status) => orders[status] === 0) && recentOrders.length === 0;
  return (
    <DashCard className={className} delay={delay} aria-labelledby="orders-title">
      <CardTitle
        id="orders-title"
        title="Online orders"
        hint="Placed by customers on AVENZA"
        link={{ href: queue, label: "Open queue" }}
      />
      {none ? (
        <EmptyState
          compact
          className="mt-4"
          icon={ClipboardList}
          title="No online orders yet"
          description="When customers order from your shop on AVENZA, new and ready orders show up here."
        />
      ) : (
        <>
          <ul className="mt-4 grid grid-cols-4 gap-2" aria-label="Open orders by status">
            {ORDER_STATUSES.map((status) => {
              const style = ORDER_STATUS_STYLE[status];
              return (
                <li key={status}>
                  <Link
                    href={`${queue}?status=${status}` as Route}
                    aria-label={`${style?.label ?? status}: ${orders[status]}`}
                    className={cn(
                      "flex flex-col-reverse rounded-xl px-1.5 py-3 text-center ring-1 transition ring-inset hover:shadow-sm",
                      orders[status] ? style?.tile : "bg-slate-50 text-slate-600 ring-slate-100",
                    )}
                  >
                    <span className="mt-1.5 truncate text-[11px] font-medium">{style?.label}</span>
                    <span className="text-xl leading-none font-bold tabular-nums">
                      {orders[status]}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {recentOrders.length > 0 ? (
            <ul className="mt-3 divide-y divide-slate-100" aria-label="Recent orders">
              {recentOrders.map((order) => {
                const style = ORDER_STATUS_STYLE[order.status];
                return (
                  <li key={order.id}>
                    <Link
                      href={`${queue}?q=${encodeURIComponent(order.orderNumber)}` as Route}
                      className="flex items-center gap-3 rounded-lg py-2.5 transition hover:bg-slate-50"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {order.customerName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          <span className="font-mono">{order.orderNumber}</span> ·{" "}
                          {formatRelativeTime(order.createdAt)}
                        </p>
                      </div>
                      <StatusBadge tone={style?.tone ?? "neutral"}>
                        {style?.label ?? order.status}
                      </StatusBadge>
                      <span className="w-20 shrink-0 text-right text-sm font-semibold tabular-nums sm:w-24">
                        {formatPaise(order.grandTotalPaise)}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </>
      )}
    </DashCard>
  );
}
