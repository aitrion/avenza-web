"use client";

import {
  Ban,
  BadgeCheck,
  ChefHat,
  CircleSlash,
  Mail,
  MapPin,
  PackageCheck,
  Phone,
  ReceiptText,
  Store,
  ThumbsUp,
  Truck,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { useToast } from "@/components/feedback/toast";
import { Button } from "@/components/ui/button";
import { billHref } from "@/features/billing/links";
import { formatPhone } from "@/features/customers/schemas";
import { describeApiError } from "@/lib/api";
import { formatDateTime, formatRelativeTime } from "@/lib/format/date";
import { cn } from "@/lib/utils";

import { useShopOrderMutation } from "../hooks";
import {
  fulfilmentLabel,
  paymentSummary,
  shopOrderActions,
  type Order,
  type ShopOrderAction,
} from "../schemas";
import {
  itemCountLabel,
  OrderItemsList,
  OrderPaymentBadge,
  OrderStatusBadge,
  OrderTotalsList,
} from "./order-bits";
import {
  CompleteOrderDialog,
  ConfirmPaymentDialog,
  ORDER_ACTION_ERRORS,
  PaymentNotReceivedDialog,
  ReasonDialog,
} from "./shop-order-dialogs";

/** Actions that need no dialog: one tap moves the order on. */
const STEP_ACTIONS = {
  accept: { label: "Accept", pending: "Accepting…", icon: ThumbsUp, done: "accepted" },
  preparing: {
    label: "Start preparing",
    pending: "Updating…",
    icon: ChefHat,
    done: "is being prepared",
  },
  ready: { label: "Mark ready", pending: "Updating…", icon: PackageCheck, done: "is ready" },
} as const satisfies Record<
  string,
  { label: string; pending: string; icon: LucideIcon; done: string }
>;

type StepAction = keyof typeof STEP_ACTIONS;
type DialogAction = Exclude<ShopOrderAction, StepAction>;

const ACTION_RANK: Record<ShopOrderAction, number> = {
  accept: 0,
  preparing: 0,
  ready: 0,
  complete: 0,
  "confirm-payment": 1,
  "payment-not-received": 2,
  reject: 3,
  cancel: 3,
};

function isStep(action: ShopOrderAction): action is StepAction {
  return action in STEP_ACTIONS;
}

const DIALOG_BUTTONS: Record<
  DialogAction,
  { label: string; icon: LucideIcon; variant: "default" | "outline" | "ghost" }
> = {
  complete: { label: "Complete", icon: BadgeCheck, variant: "default" },
  "confirm-payment": { label: "Confirm payment", icon: BadgeCheck, variant: "outline" },
  "payment-not-received": { label: "Payment not received", icon: CircleSlash, variant: "outline" },
  reject: { label: "Reject", icon: XCircle, variant: "ghost" },
  cancel: { label: "Cancel order", icon: Ban, variant: "ghost" },
};

/**
 * One online order in the shop queue: who, how (pickup or delivery), what,
 * the server's totals, the payment mode and status with the customer's
 * reference, and the actions the member may take (order.manage) for its
 * status. The server enforces every transition.
 */
export function ShopOrderCard({
  shopId,
  order,
  canManage,
}: {
  shopId: string;
  order: Order;
  canManage: boolean;
}) {
  const { notify } = useToast();
  const mutation = useShopOrderMutation(shopId, order.id);
  const [dialog, setDialog] = useState<DialogAction | null>(null);
  const [pendingStep, setPendingStep] = useState<StepAction | null>(null);
  // Moving the order on first, then payment, then the destructive ones.
  const actions = [...shopOrderActions(order, canManage)].sort(
    (a, b) => ACTION_RANK[a] - ACTION_RANK[b],
  );
  const delivery = order.fulfilment === "delivery";

  async function step(action: StepAction) {
    setPendingStep(action);
    try {
      await mutation.mutateAsync({ action });
      notify(`Order ${order.orderNumber} ${STEP_ACTIONS[action].done}.`);
    } catch (caught) {
      notify(describeApiError(caught, ORDER_ACTION_ERRORS).message, { tone: "error" });
    } finally {
      setPendingStep(null);
    }
  }

  const titleId = `order-${order.id}-title`;
  return (
    <li aria-labelledby={titleId} className="card-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 id={titleId} className="flex flex-wrap items-center gap-2 text-base font-semibold">
            <span className="font-mono">{order.orderNumber}</span>
            <OrderStatusBadge status={order.status} />
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            <time dateTime={order.createdAt} title={formatDateTime(order.createdAt)}>
              {formatRelativeTime(order.createdAt)}
            </time>{" "}
            · {itemCountLabel(order.items)}
          </p>
        </div>
        {order.billId ? (
          <Button asChild variant="outline" size="sm" className="h-10">
            <Link href={billHref(shopId, order.billId)}>
              <ReceiptText aria-hidden="true" />
              View bill
            </Link>
          </Button>
        ) : null}
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-3 text-sm">
          <div>
            <p className="font-semibold text-foreground">{order.customer.name}</p>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
              {order.customer.phone ? (
                <a
                  href={`tel:${order.customer.phone}`}
                  className="inline-flex min-h-9 items-center gap-1.5 font-medium text-primary-dark hover:underline"
                >
                  <Phone aria-hidden="true" className="size-4" />
                  {formatPhone(order.customer.phone)}
                </a>
              ) : null}
              <a
                href={`mailto:${order.customer.email}`}
                className="inline-flex min-h-9 min-w-0 items-center gap-1.5 font-medium break-all text-primary-dark hover:underline"
              >
                <Mail aria-hidden="true" className="size-4 shrink-0" />
                {order.customer.email}
              </a>
            </div>
          </div>
          <p className="flex items-start gap-2">
            {delivery ? (
              <Truck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary-dark" />
            ) : (
              <Store aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary-dark" />
            )}
            <span>
              <span className="font-medium">{fulfilmentLabel(order.fulfilment)}</span>
              {delivery && order.deliveryAddress ? (
                <span className="mt-0.5 flex items-start gap-1.5 break-words text-slate-700">
                  <MapPin aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                  {order.deliveryAddress}
                </span>
              ) : null}
            </span>
          </p>
          {order.note ? (
            <p className="rounded-xl bg-amber-50 px-3 py-2 break-words text-amber-900">
              <span className="font-semibold">Customer note: </span>
              {order.note}
            </p>
          ) : null}
          <div className="space-y-1">
            <p className="flex flex-wrap items-center gap-2">
              <span className="text-muted-foreground">Payment</span>
              <OrderPaymentBadge status={order.payment.status} />
            </p>
            <p className="font-medium break-words" data-testid="order-payment-summary">
              {paymentSummary(order.payment)}
            </p>
          </div>
          {order.status === "placed" && order.reservationExpiresAt ? (
            <p className="text-xs text-muted-foreground">
              Accept by {formatDateTime(order.reservationExpiresAt)}, or the order is cancelled
              automatically and the stock released.
            </p>
          ) : null}
        </div>

        <div className="rounded-xl border border-slate-100 bg-slate-50/50 px-3 py-1">
          <OrderItemsList items={order.items} />
          <div className="border-t border-slate-200 py-2.5">
            <OrderTotalsList totals={order.totals} />
          </div>
        </div>
      </div>

      {actions.length > 0 ? (
        <div
          role="group"
          aria-label={`Actions for ${order.orderNumber}`}
          className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4"
        >
          {actions.map((action) => {
            if (isStep(action)) {
              const config = STEP_ACTIONS[action];
              const Icon = config.icon;
              const pending = pendingStep === action;
              return (
                <Button
                  key={action}
                  type="button"
                  size="lg"
                  disabled={mutation.isPending}
                  aria-busy={pending || undefined}
                  onClick={() => void step(action)}
                >
                  <Icon aria-hidden="true" />
                  {pending ? config.pending : config.label}
                </Button>
              );
            }
            const config = DIALOG_BUTTONS[action];
            const Icon = config.icon;
            return (
              <Button
                key={action}
                type="button"
                size="lg"
                variant={config.variant}
                disabled={mutation.isPending}
                className={cn(config.variant === "ghost" && "text-red-700 hover:text-red-800")}
                onClick={() => setDialog(action)}
              >
                <Icon aria-hidden="true" />
                {config.label}
              </Button>
            );
          })}
        </div>
      ) : null}

      {actions.includes("reject") ? (
        <ReasonDialog
          action="reject"
          shopId={shopId}
          order={order}
          open={dialog === "reject"}
          onOpenChange={(open) => setDialog(open ? "reject" : null)}
        />
      ) : null}
      {actions.includes("cancel") ? (
        <ReasonDialog
          action="cancel"
          shopId={shopId}
          order={order}
          open={dialog === "cancel"}
          onOpenChange={(open) => setDialog(open ? "cancel" : null)}
        />
      ) : null}
      {actions.includes("confirm-payment") ? (
        <ConfirmPaymentDialog
          shopId={shopId}
          order={order}
          open={dialog === "confirm-payment"}
          onOpenChange={(open) => setDialog(open ? "confirm-payment" : null)}
        />
      ) : null}
      {actions.includes("payment-not-received") ? (
        <PaymentNotReceivedDialog
          shopId={shopId}
          order={order}
          open={dialog === "payment-not-received"}
          onOpenChange={(open) => setDialog(open ? "payment-not-received" : null)}
        />
      ) : null}
      {actions.includes("complete") ? (
        <CompleteOrderDialog
          shopId={shopId}
          order={order}
          open={dialog === "complete"}
          onOpenChange={(open) => setDialog(open ? "complete" : null)}
        />
      ) : null}
    </li>
  );
}
