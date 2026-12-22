"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { useToast } from "@/components/feedback/toast";
import { MoneyField } from "@/components/forms/money-field";
import { SelectField } from "@/components/forms/select-field";
import { TextareaField } from "@/components/forms/textarea-field";
import { PAYMENT_METHOD_LABELS, PAYMENT_METHODS } from "@/features/billing/schemas";
import { describeApiError } from "@/lib/api";
import { formatPaise, paiseToRupeesInput, rupeesToPaise } from "@/lib/format/money";

import type { ShopOrderTransition } from "../api";
import { useShopOrderMutation } from "../hooks";
import {
  completeOrderFormSchema,
  confirmMethodFor,
  defaultCompleteMethod,
  noteFormSchema,
  paymentModeLabel,
  reasonFormSchema,
  shortReference,
  type CompleteOrderFormInput,
  type CompleteOrderFormOutput,
  type NoteFormValues,
  type Order,
  type ReasonFormValues,
} from "../schemas";

/** Copy for the errors an order write can hit when the order changed meanwhile. */
export const ORDER_ACTION_ERRORS: Record<string, string> = {
  invalid_state_transition:
    "This order changed in the meantime (the customer may have cancelled it). The list is refreshed.",
  insufficient_stock: "There isn't enough stock to complete this order. Check the inventory.",
};

interface DialogProps {
  shopId: string;
  order: Order;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Runs one order transition and reports the outcome; shared by every dialog. */
function useTransition(shopId: string, order: Order) {
  const mutation = useShopOrderMutation(shopId, order.id);
  const [error, setError] = useState<string | null>(null);
  async function run(transition: ShopOrderTransition): Promise<Order | null> {
    setError(null);
    try {
      return await mutation.mutateAsync(transition);
    } catch (caught) {
      setError(describeApiError(caught, ORDER_ACTION_ERRORS).message);
      return null;
    }
  }
  function reset() {
    setError(null);
    mutation.reset();
  }
  return { run, reset, error, pending: mutation.isPending };
}

/** Reject (while placed) or cancel (accepted, preparing, ready) with a reason for the customer. */
export function ReasonDialog({
  shopId,
  order,
  open,
  onOpenChange,
  action,
}: DialogProps & { action: "reject" | "cancel" }) {
  const { notify } = useToast();
  const transition = useTransition(shopId, order);
  const form = useForm<ReasonFormValues>({
    resolver: zodResolver(reasonFormSchema),
    defaultValues: { reason: "" },
  });
  const reject = action === "reject";

  function close(next: boolean) {
    if (!next) {
      form.reset({ reason: "" });
      transition.reset();
    }
    onOpenChange(next);
  }

  const onSubmit = form.handleSubmit(async ({ reason }) => {
    const done = await transition.run({ action, body: { reason } });
    if (done) {
      notify(`Order ${order.orderNumber} ${reject ? "rejected" : "cancelled"}.`);
      close(false);
    }
  });

  const formId = `order-${action}-form-${order.id}`;
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={close}
      title={`${reject ? "Reject" : "Cancel"} order ${order.orderNumber}?`}
      description={`The reserved items go back into stock and ${order.customer.name} is told the reason by email.`}
      confirmLabel={reject ? "Reject order" : "Cancel order"}
      pendingLabel={reject ? "Rejecting…" : "Cancelling…"}
      destructive
      pending={transition.pending}
      error={transition.error}
      onConfirm={() => undefined}
      formId={formId}
    >
      <form id={formId} noValidate onSubmit={onSubmit}>
        <TextareaField
          id={`${formId}-reason`}
          label="Reason for the customer"
          labelSuffix="*"
          rows={2}
          autoFocus
          placeholder={reject ? "e.g. Out of stock today" : "e.g. Shop closed early"}
          error={form.formState.errors.reason?.message}
          {...form.register("reason")}
        />
      </form>
    </ConfirmDialog>
  );
}

/** The customer's UPI/bank payment reached the shop: mark the order paid. */
export function ConfirmPaymentDialog({ shopId, order, open, onOpenChange }: DialogProps) {
  const { notify } = useToast();
  const transition = useTransition(shopId, order);
  const upi = order.payment.mode === "upi";

  function close(next: boolean) {
    if (!next) transition.reset();
    onOpenChange(next);
  }

  async function confirm() {
    const done = await transition.run({
      action: "confirm-payment",
      body: { method: confirmMethodFor(order.payment.mode) },
    });
    if (done) {
      notify(`Payment for ${order.orderNumber} confirmed.`);
      close(false);
    }
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={close}
      title={`Confirm payment for ${order.orderNumber}?`}
      description={
        <>
          <p>
            Check that {formatPaise(order.totals.grandTotalPaise)} from {order.customer.name}{" "}
            reached your {upi ? "UPI app" : "bank account"}
            {order.payment.reference
              ? ` with reference ${order.payment.reference}`
              : " (the customer hasn't entered a reference)"}
            .
          </p>
          <p className="mt-2">
            The order is then marked paid by {paymentModeLabel(order.payment.mode)}.
          </p>
        </>
      }
      confirmLabel="Confirm payment"
      pendingLabel="Confirming…"
      pending={transition.pending}
      error={transition.error}
      onConfirm={() => void confirm()}
    />
  );
}

/** The customer says they paid, but the money isn't there: back to "not paid", with a note. */
export function PaymentNotReceivedDialog({ shopId, order, open, onOpenChange }: DialogProps) {
  const { notify } = useToast();
  const transition = useTransition(shopId, order);
  const form = useForm<NoteFormValues>({
    resolver: zodResolver(noteFormSchema),
    defaultValues: { note: "" },
  });

  function close(next: boolean) {
    if (!next) {
      form.reset({ note: "" });
      transition.reset();
    }
    onOpenChange(next);
  }

  const onSubmit = form.handleSubmit(async ({ note }) => {
    const done = await transition.run({ action: "payment-not-received", body: { note } });
    if (done) {
      notify(`${order.customer.name} is asked to check the payment.`);
      close(false);
    }
  });

  const formId = `order-not-received-form-${order.id}`;
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={close}
      title="Payment not received?"
      description={`The payment for ${order.orderNumber} goes back to "Not paid yet"${
        order.payment.reference ? ` (reference ${shortReference(order.payment.reference)})` : ""
      } and ${order.customer.name} is emailed your note.`}
      confirmLabel="Send to the customer"
      pendingLabel="Sending…"
      pending={transition.pending}
      error={transition.error}
      onConfirm={() => undefined}
      formId={formId}
    >
      <form id={formId} noValidate onSubmit={onSubmit}>
        <TextareaField
          id={`${formId}-note`}
          label="Note for the customer"
          labelSuffix="*"
          rows={2}
          autoFocus
          placeholder="e.g. No payment with this UTR reached our account"
          error={form.formState.errors.note?.message}
          {...form.register("note")}
        />
      </form>
    </ConfirmDialog>
  );
}

/**
 * Complete a ready order: this creates the bill. If the payment is already
 * confirmed, nothing is asked; otherwise the method and the amount received
 * now. Anything left goes to the customer's khata like any bill.
 */
export function CompleteOrderDialog({
  shopId,
  order,
  open,
  onOpenChange,
  onCompleted,
}: DialogProps & { onCompleted?: (order: Order) => void }) {
  const { notify } = useToast();
  const transition = useTransition(shopId, order);
  const paid = order.payment.status === "paid";
  const total = order.totals.grandTotalPaise;
  const defaults: CompleteOrderFormInput = {
    paymentMethod: defaultCompleteMethod(order.payment.mode),
    amount: paiseToRupeesInput(total),
  };
  const form = useForm<CompleteOrderFormInput, unknown, CompleteOrderFormOutput>({
    resolver: zodResolver(completeOrderFormSchema(total)),
    defaultValues: defaults,
  });
  const amountInput = useWatch({ control: form.control, name: "amount" });
  const received = rupeesToPaise(amountInput ?? "");
  /** An estimate for the cashier; the bill (with its own round-off) decides. */
  const dueEstimate = received !== null && received < total ? total - received : 0;

  function close(next: boolean) {
    if (!next) {
      form.reset(defaults);
      transition.reset();
    }
    onOpenChange(next);
  }

  async function complete(body: ShopOrderTransition) {
    const done = await transition.run(body);
    if (done) {
      notify(`Order ${order.orderNumber} completed. Bill created.`);
      onCompleted?.(done);
      close(false);
    }
  }

  const onSubmit = form.handleSubmit(({ paymentMethod, amount }) =>
    complete({ action: "complete", body: { paymentMethod, paidPaise: amount } }),
  );

  const formId = `order-complete-form-${order.id}`;
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={close}
      title={`Complete order ${order.orderNumber}?`}
      description={
        paid
          ? `The payment is confirmed, so the bill for ${formatPaise(total)} is created as paid in full. The reserved stock is handed over.`
          : `This creates the bill for ${order.customer.name} (order total ${formatPaise(total)}). Enter what you received now.`
      }
      confirmLabel="Complete and create bill"
      pendingLabel="Completing…"
      pending={transition.pending}
      error={transition.error}
      onConfirm={() => void complete({ action: "complete", body: {} })}
      {...(paid ? {} : { formId })}
    >
      {paid ? null : (
        <form id={formId} noValidate onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
          <SelectField
            id={`${formId}-method`}
            label="Payment method"
            options={PAYMENT_METHODS.map((method) => ({
              value: method,
              label: PAYMENT_METHOD_LABELS[method],
            }))}
            error={form.formState.errors.paymentMethod?.message}
            {...form.register("paymentMethod")}
          />
          <MoneyField
            id={`${formId}-amount`}
            label="Amount received"
            hint="0 if nothing was paid yet"
            error={form.formState.errors.amount?.message}
            {...form.register("amount")}
          />
          <p className="text-sm sm:col-span-2" aria-live="polite">
            {dueEstimate > 0 ? (
              <span className="font-semibold text-warning-strong">
                About {formatPaise(dueEstimate)} goes to {order.customer.name}&apos;s khata. The
                bill&apos;s round-off decides the exact due.
              </span>
            ) : (
              <span className="text-muted-foreground">Paid in full: nothing goes to khata.</span>
            )}
          </p>
        </form>
      )}
    </ConfirmDialog>
  );
}
