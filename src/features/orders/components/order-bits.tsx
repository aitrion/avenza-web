import {
  Ban,
  CheckCircle2,
  CircleDashed,
  Clock,
  Hourglass,
  PackageCheck,
  PackageOpen,
  ThumbsUp,
  TimerOff,
  XCircle,
  type LucideIcon,
} from "lucide-react";

import { StatusBadge, type StatusTone } from "@/components/data/status-badge";
import { formatBps } from "@/lib/constants/gst";
import { formatDateTime } from "@/lib/format/date";
import { formatPaise } from "@/lib/format/money";
import { cn } from "@/lib/utils";

import {
  isActiveOrder,
  orderPaymentStatusLabel,
  orderStatusLabel,
  type Order,
  type OrderItem,
  type OrderPaymentStatus,
  type OrderStatus,
  type OrderTotals,
} from "../schemas";

const STATUS_STYLE: Record<OrderStatus, { tone: StatusTone; icon: LucideIcon }> = {
  placed: { tone: "pending", icon: Clock },
  accepted: { tone: "info", icon: ThumbsUp },
  preparing: { tone: "info", icon: PackageOpen },
  ready: { tone: "success", icon: PackageCheck },
  completed: { tone: "success", icon: CheckCircle2 },
  rejected: { tone: "danger", icon: XCircle },
  cancelled: { tone: "neutral", icon: Ban },
  expired: { tone: "neutral", icon: TimerOff },
};

/** Order status, always icon plus text. */
export function OrderStatusBadge({ status }: { status: string }) {
  const style = STATUS_STYLE[status as OrderStatus] ?? { tone: "neutral" as const, icon: Clock };
  return (
    <StatusBadge tone={style.tone} icon={style.icon}>
      {orderStatusLabel(status)}
    </StatusBadge>
  );
}

const PAYMENT_STYLE: Record<OrderPaymentStatus, { tone: StatusTone; icon: LucideIcon }> = {
  pending: { tone: "warning", icon: CircleDashed },
  awaiting_confirmation: { tone: "pending", icon: Hourglass },
  paid: { tone: "success", icon: CheckCircle2 },
};

/** Not paid yet / Awaiting confirmation / Paid. */
export function OrderPaymentBadge({ status }: { status: string }) {
  const style = PAYMENT_STYLE[status as OrderPaymentStatus] ?? {
    tone: "neutral" as const,
    icon: CircleDashed,
  };
  return (
    <StatusBadge tone={style.tone} icon={style.icon}>
      {orderPaymentStatusLabel(status)}
    </StatusBadge>
  );
}

/** The normal path of an open order, for the steps still to come. */
const HAPPY_PATH: readonly OrderStatus[] = [
  "placed",
  "accepted",
  "preparing",
  "ready",
  "completed",
];

/**
 * The order's progress from `statusHistory` (oldest first), then the steps
 * still to come while the order is open. Done steps carry a check and their
 * time; upcoming ones say "Not yet", so nothing relies on colour.
 */
export function OrderTimeline({ order }: { order: Pick<Order, "status" | "statusHistory"> }) {
  const history = [...order.statusHistory].sort((a, b) => a.at.localeCompare(b.at));
  const reached = new Set(history.map((entry) => entry.status));
  const upcoming = isActiveOrder(order)
    ? HAPPY_PATH.filter(
        (status) =>
          !reached.has(status) &&
          HAPPY_PATH.indexOf(status) > HAPPY_PATH.indexOf(order.status as OrderStatus),
      )
    : [];

  return (
    <ol aria-label="Order progress" className="relative space-y-4">
      {history.map((entry, index) => {
        const style = STATUS_STYLE[entry.status as OrderStatus] ?? { icon: Clock };
        const Icon = style.icon;
        const last = index === history.length - 1 && upcoming.length === 0;
        return (
          <li key={`${entry.status}-${entry.at}`} className="relative flex gap-3">
            {!last ? (
              <span
                aria-hidden="true"
                className="absolute top-9 bottom-[-1rem] left-[17px] w-0.5 bg-primary/30"
              />
            ) : null}
            <span className="relative flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-primary-dark ring-1 ring-primary/30">
              <Icon aria-hidden="true" className="size-4" />
            </span>
            <div className="min-w-0 pt-1">
              <p className="font-semibold text-foreground">{orderStatusLabel(entry.status)}</p>
              <p className="text-xs text-muted-foreground">
                <time dateTime={entry.at}>{formatDateTime(entry.at)}</time>
                {entry.byName ? ` · by ${entry.byName}` : ""}
              </p>
              {entry.note ? (
                <p className="mt-1 text-sm break-words text-slate-700">{entry.note}</p>
              ) : null}
            </div>
          </li>
        );
      })}
      {upcoming.map((status, index) => {
        const Icon = STATUS_STYLE[status].icon;
        return (
          <li key={status} className="relative flex gap-3">
            {index < upcoming.length - 1 ? (
              <span
                aria-hidden="true"
                className="absolute top-9 bottom-[-1rem] left-[17px] w-0.5 border-l-2 border-dashed border-slate-200"
              />
            ) : null}
            <span className="relative flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-slate-300 bg-white text-slate-500">
              <Icon aria-hidden="true" className="size-4" />
            </span>
            <div className="min-w-0 pt-1">
              <p className="font-medium text-slate-600">{orderStatusLabel(status)}</p>
              <p className="text-xs text-muted-foreground">Not yet</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** The order's lines with the server's prices. */
export function OrderItemsList({ items, className }: { items: OrderItem[]; className?: string }) {
  return (
    <ul aria-label="Items" className={cn("divide-y divide-slate-100", className)}>
      {items.map((item) => (
        <li key={item.productId} className="flex items-start justify-between gap-3 py-2.5">
          <div className="min-w-0">
            <p className="font-medium break-words text-foreground">{item.name}</p>
            <p className="text-xs text-muted-foreground">
              {item.quantity} × {formatPaise(item.unitPricePaise)}
              {item.packSize ? ` · ${item.packSize}` : ""}
              {item.taxRateBps ? ` · GST ${formatBps(item.taxRateBps)}` : ""}
            </p>
          </div>
          <p className="shrink-0 font-semibold tabular-nums">{formatPaise(item.totalPaise)}</p>
        </li>
      ))}
    </ul>
  );
}

/** Items, tax and the total, as the server calculated them. */
export function OrderTotalsList({ totals }: { totals: OrderTotals }) {
  return (
    <dl className="space-y-1.5 text-sm">
      <div className="flex justify-between gap-3">
        <dt className="text-muted-foreground">Items</dt>
        <dd className="tabular-nums">{formatPaise(totals.subtotalPaise)}</dd>
      </div>
      <div className="flex justify-between gap-3">
        <dt className="text-muted-foreground">Tax</dt>
        <dd className="tabular-nums">{formatPaise(totals.taxPaise)}</dd>
      </div>
      <div className="flex justify-between gap-3 border-t border-dashed border-slate-200 pt-1.5 text-base font-bold">
        <dt>Total</dt>
        <dd className="tabular-nums">{formatPaise(totals.grandTotalPaise)}</dd>
      </div>
    </dl>
  );
}

/** "3 items" (by quantity). */
export function itemCountLabel(items: readonly OrderItem[]): string {
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  return `${count} ${count === 1 ? "item" : "items"}`;
}
