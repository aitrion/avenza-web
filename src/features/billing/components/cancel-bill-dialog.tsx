"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { useToast } from "@/components/feedback/toast";
import { TextareaField } from "@/components/forms/textarea-field";
import { describeApiError } from "@/lib/api";
import { formatPaise } from "@/lib/format/money";

import { useCancelBillMutation } from "../hooks";
import { cancelBillFormSchema, type Bill, type CancelBillFormValues } from "../schemas";

interface CancelBillDialogProps {
  shopId: string;
  bill: Bill;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Cancel a completed bill (bill.cancel, owner) with a reason. The server puts
 * the stock back, reverses the remaining due in the khata and keeps payments
 * already received. It can't be undone.
 */
export function CancelBillDialog({ shopId, bill, open, onOpenChange }: CancelBillDialogProps) {
  const { notify } = useToast();
  const cancel = useCancelBillMutation(shopId, bill.id);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<CancelBillFormValues>({
    resolver: zodResolver(cancelBillFormSchema),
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
      notify(`Bill ${bill.invoiceNumber} cancelled.`);
      close(false);
    } catch (caught) {
      setError(
        describeApiError(caught, {
          invalid_state_transition: "This bill is already cancelled. Refresh to see it.",
        }).message,
      );
    }
  });

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={close}
      title={`Cancel bill ${bill.invoiceNumber}?`}
      description={
        <>
          <p>
            Total {formatPaise(bill.totals.grandTotalPaise)} for {bill.customer.name || "walk-in"}.
            The items go back into stock
            {bill.payment.duePaise > 0
              ? ` and the due of ${formatPaise(bill.payment.duePaise)} is removed from the khata`
              : ""}
            . Payments already received stay recorded.
          </p>
          <p className="mt-2 font-semibold">This can&apos;t be undone.</p>
        </>
      }
      confirmLabel="Cancel bill"
      pendingLabel="Cancelling…"
      destructive
      pending={cancel.isPending}
      error={error}
      onConfirm={() => undefined}
      formId="cancel-bill-form"
    >
      <form id="cancel-bill-form" noValidate onSubmit={onSubmit}>
        <TextareaField
          id="cancel-reason"
          label="Reason"
          labelSuffix="*"
          rows={2}
          autoFocus
          placeholder="e.g. Wrong items billed"
          error={form.formState.errors.reason?.message}
          {...form.register("reason")}
        />
      </form>
    </ConfirmDialog>
  );
}
