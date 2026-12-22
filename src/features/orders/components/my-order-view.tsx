"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  MapPin,
  PartyPopper,
  ReceiptText,
  Send,
  Store,
  Truck,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { CardTitle, DashCard } from "@/components/dashboard";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { useToast } from "@/components/feedback/toast";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { TextareaField } from "@/components/forms/textarea-field";
import { TextField } from "@/components/forms/text-field";
import { BackLink } from "@/components/layout/back-link";
import { LoadingState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { myBillHref, myOrdersHref } from "@/features/account/links";
import { storefrontHref } from "@/features/marketplace/links";
import { marketplaceQueries } from "@/features/marketplace/queries";
import { describeApiError } from "@/lib/api";
import { formatDateTime } from "@/lib/format/date";

import { useCancelMyOrderMutation, usePaymentReferenceMutation } from "../hooks";
import { orderQueries } from "../queries";
import {
  canCustomerCancel,
  fulfilmentLabel,
  MAX_REFERENCE_LENGTH,
  needsDirectPayment,
  paymentModeLabel,
  reasonFormSchema,
  referenceFormSchema,
  type Order,
  type ReasonFormValues,
  type ReferenceFormValues,
} from "../schemas";
import {
  OrderItemsList,
  OrderPaymentBadge,
  OrderStatusBadge,
  OrderTimeline,
  OrderTotalsList,
} from "./order-bits";
import { BankPayPanel, CashPayNote, UpiPayPanel } from "./pay-panels";

/**
 * /account/orders/[orderId]: progress, items and the server's totals, how to
 * pay (QR with the order number as `tn`, or the bank details) and the
 * reference form until the shop marks it paid, cancel while `placed`, and the
 * bill once the order is completed. Open orders refetch every 30 s and on focus.
 */
export function MyOrderView({ orderId }: { orderId: string }) {
  const order = useQuery(orderQueries.myDetail(orderId));
  const justPlaced = useSearchParams().get("placed") === "1";

  return (
    <div className="space-y-5">
      <BackLink href={myOrdersHref}>All orders</BackLink>
      <QueryState
        query={order}
        errorTitle="We couldn't load this order"
        loading={<LoadingState label="Loading order…" rows={6} />}
      >
        {(data) => <MyOrderBody order={data} justPlaced={justPlaced} />}
      </QueryState>
    </div>
  );
}

function MyOrderBody({ order, justPlaced }: { order: Order; justPlaced: boolean }) {
  const [cancelling, setCancelling] = useState(false);
  const delivery = order.fulfilment === "delivery";

  return (
    <div className="space-y-5">
      {justPlaced && order.status === "placed" ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800"
        >
          <PartyPopper aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          <div>
            <p className="font-semibold">Order placed</p>
            <p className="text-sm">
              {order.shopName} will confirm it soon. We&apos;ll email you when its status changes.
            </p>
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[clamp(1.375rem,1vw+1.1rem,1.75rem)] leading-tight">
              Order {order.orderNumber}
            </h1>
            <OrderStatusBadge status={order.status} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            From{" "}
            <Link
              href={storefrontHref({ id: order.shopId, slug: null })}
              className="font-semibold text-primary-dark hover:underline"
            >
              {order.shopName}
            </Link>{" "}
            · placed {formatDateTime(order.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {order.billId ? (
            <Button asChild>
              <Link href={myBillHref(order.billId)}>
                <ReceiptText aria-hidden="true" />
                View bill
              </Link>
            </Button>
          ) : null}
          {canCustomerCancel(order) ? (
            <Button type="button" variant="outline" onClick={() => setCancelling(true)}>
              <XCircle aria-hidden="true" />
              Cancel order
            </Button>
          ) : null}
        </div>
      </div>

      {order.status === "placed" && order.reservationExpiresAt ? (
        <p className="text-sm text-muted-foreground">
          Your items are reserved. If {order.shopName} doesn&apos;t accept the order by{" "}
          {formatDateTime(order.reservationExpiresAt)}, it is cancelled automatically.
        </p>
      ) : null}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="space-y-5">
          <DashCard aria-labelledby="order-progress-title">
            <CardTitle id="order-progress-title" title="Progress" />
            <div className="mt-4">
              <OrderTimeline order={order} />
            </div>
          </DashCard>

          <DashCard aria-labelledby="order-fulfilment-title">
            <CardTitle id="order-fulfilment-title" title={fulfilmentLabel(order.fulfilment)} />
            <p className="mt-3 flex items-start gap-2 text-sm text-slate-700">
              {delivery ? (
                <Truck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary-dark" />
              ) : (
                <Store aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary-dark" />
              )}
              {delivery
                ? "The shop delivers to:"
                : `Collect it from ${order.shopName} when it is ready.`}
            </p>
            {delivery && order.deliveryAddress ? (
              <p className="mt-1 flex items-start gap-2 text-sm break-words text-foreground">
                <MapPin
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                />
                {order.deliveryAddress}
              </p>
            ) : null}
            {order.note ? (
              <p className="mt-3 text-sm break-words">
                <span className="text-muted-foreground">Your note: </span>
                {order.note}
              </p>
            ) : null}
          </DashCard>
        </div>

        <div className="space-y-5">
          <PaymentCard order={order} />
          <DashCard aria-labelledby="order-items-title">
            <CardTitle id="order-items-title" title="Items" />
            <OrderItemsList items={order.items} className="mt-2" />
            <div className="mt-3 border-t border-slate-100 pt-3">
              <OrderTotalsList totals={order.totals} />
            </div>
          </DashCard>
        </div>
      </div>

      {canCustomerCancel(order) ? (
        <CancelOrderDialog order={order} open={cancelling} onOpenChange={setCancelling} />
      ) : null}
    </div>
  );
}

function PaymentCard({ order }: { order: Order }) {
  const direct = needsDirectPayment(order);
  const options = useQuery({ ...marketplaceQueries.paymentOptions(order.shopId), enabled: direct });
  const amount = order.totals.grandTotalPaise;

  return (
    <DashCard aria-labelledby="order-payment-title">
      <CardTitle
        id="order-payment-title"
        title="Payment"
        action={<OrderPaymentBadge status={order.payment.status} />}
      />
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">Mode</dt>
          <dd className="font-medium">{paymentModeLabel(order.payment.mode)}</dd>
        </div>
        {order.payment.reference ? (
          <div className="min-w-0">
            <dt className="text-xs text-muted-foreground">Your reference</dt>
            <dd className="font-mono font-medium break-all">{order.payment.reference}</dd>
          </div>
        ) : null}
      </dl>

      {order.payment.status === "paid" ? (
        <p className="mt-3 flex items-start gap-2 text-sm text-emerald-800">
          <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {order.payment.confirmedByName
            ? `Confirmed by ${order.payment.confirmedByName}`
            : "The shop has your payment"}
          {order.payment.paidAt || order.payment.confirmedAt
            ? ` on ${formatDateTime((order.payment.paidAt ?? order.payment.confirmedAt) as string)}`
            : ""}
          .
        </p>
      ) : null}

      {direct ? (
        <div className="mt-4 space-y-4">
          {order.payment.status === "awaiting_confirmation" ? (
            <p className="rounded-xl bg-violet-50 p-3 text-sm text-violet-800">
              {order.shopName} will check your payment and confirm it. If you entered the wrong
              reference, update it below.
            </p>
          ) : null}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
            <QueryState
              query={options}
              errorTitle="We couldn't load the shop's payment details"
              loading={<LoadingState label="Loading payment details…" rows={2} />}
            >
              {(data) =>
                order.payment.mode === "upi" ? (
                  <UpiPayPanel
                    upiId={data.upiId}
                    upiName={data.upiName}
                    qrImageUrl={data.qrImageUrl}
                    shopName={order.shopName}
                    amountPaise={amount}
                    orderNumber={order.orderNumber}
                  />
                ) : data.bank ? (
                  <BankPayPanel
                    bank={data.bank}
                    amountPaise={amount}
                    orderNumber={order.orderNumber}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    The shop has removed its bank details. Contact the shop to pay.
                  </p>
                )
              }
            </QueryState>
          </div>
          <PaymentReferenceForm order={order} />
        </div>
      ) : order.payment.mode === "cash" && order.payment.status !== "paid" ? (
        <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
          <CashPayNote fulfilment={order.fulfilment === "delivery" ? "delivery" : "pickup"} />
        </div>
      ) : null}
    </DashCard>
  );
}

function PaymentReferenceForm({ order }: { order: Order }) {
  const { notify } = useToast();
  const mutation = usePaymentReferenceMutation(order.id);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<ReferenceFormValues>({
    resolver: zodResolver(referenceFormSchema),
    defaultValues: { reference: order.payment.reference ?? "" },
  });
  const upi = order.payment.mode === "upi";
  const hasReference = Boolean(order.payment.reference);

  const onSubmit = form.handleSubmit(async ({ reference }) => {
    setError(null);
    try {
      await mutation.mutateAsync({ reference });
      notify("Sent to the shop. It will confirm your payment.");
    } catch (caught) {
      setError(
        describeApiError(caught, {
          invalid_state_transition:
            "This order can't take a payment reference any more. Refresh to see its status.",
        }).message,
      );
    }
  });

  return (
    <form noValidate onSubmit={onSubmit} aria-label="Payment reference" className="space-y-3">
      <TextField
        id="order-reference"
        label={upi ? "UPI transaction ID / UTR" : "Bank transfer reference (UTR)"}
        autoComplete="off"
        maxLength={MAX_REFERENCE_LENGTH}
        hint={
          hasReference
            ? "Entered the wrong one? Change it and send it again."
            : "Paid already? Enter it so the shop can match your payment."
        }
        error={form.formState.errors.reference?.message}
        {...form.register("reference")}
      />
      {error ? <FormAlert>{error}</FormAlert> : null}
      <SubmitButton pending={mutation.isPending} pendingLabel="Sending…" className="sm:w-auto">
        <Send aria-hidden="true" />
        {hasReference ? "Update reference" : "Send to the shop"}
      </SubmitButton>
    </form>
  );
}

function CancelOrderDialog({
  order,
  open,
  onOpenChange,
}: {
  order: Order;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { notify } = useToast();
  const cancel = useCancelMyOrderMutation(order.id);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<ReasonFormValues>({
    resolver: zodResolver(reasonFormSchema),
    defaultValues: { reason: "" },
  });

  function close(next: boolean) {
    if (!next) {
      form.reset({ reason: "" });
      setError(null);
      cancel.reset();
    }
    onOpenChange(next);
  }

  const onSubmit = form.handleSubmit(async ({ reason }) => {
    setError(null);
    try {
      await cancel.mutateAsync({ reason });
      notify(`Order ${order.orderNumber} cancelled.`);
      close(false);
    } catch (caught) {
      setError(
        describeApiError(caught, {
          invalid_state_transition:
            "The shop has already accepted this order, so it can't be cancelled here. Contact the shop.",
        }).message,
      );
    }
  });

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={close}
      title={`Cancel order ${order.orderNumber}?`}
      description={`${order.shopName} hasn't accepted it yet. Cancelling releases the reserved items.`}
      confirmLabel="Cancel order"
      pendingLabel="Cancelling…"
      destructive
      pending={cancel.isPending}
      error={error}
      onConfirm={() => undefined}
      formId="cancel-order-form"
    >
      <form id="cancel-order-form" noValidate onSubmit={onSubmit}>
        <TextareaField
          id="cancel-order-reason"
          label="Reason"
          labelSuffix="*"
          rows={2}
          autoFocus
          placeholder="e.g. Ordered by mistake"
          error={form.formState.errors.reason?.message}
          {...form.register("reason")}
        />
      </form>
    </ConfirmDialog>
  );
}
