"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { HandCoins } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { useToast } from "@/components/feedback/toast";
import { FormAlert } from "@/components/forms/form-alert";
import { MoneyField } from "@/components/forms/money-field";
import { SelectField } from "@/components/forms/select-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { TextField } from "@/components/forms/text-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { applyServerFieldErrors } from "@/features/auth/form-errors";
import { PAYMENT_METHOD_LABELS, PAYMENT_METHODS } from "@/features/billing/schemas";
import { customerQueries } from "@/features/customers/queries";
import { describeApiError } from "@/lib/api";
import { formatIsoDate, todayIsoDate } from "@/lib/format/date";
import { formatPaise, paiseToRupeesInput } from "@/lib/format/money";

import { useRecordKhataPaymentMutation } from "../hooks";
import {
  khataPaymentFormSchema,
  toKhataPaymentBody,
  type KhataPaymentFormInput,
  type KhataPaymentFormOutput,
} from "../schemas";

interface RecordPaymentDialogProps {
  shopId: string;
  customerId: string;
  customerName: string;
  /** The customer's khata balance ("Full balance"). */
  balancePaise: number;
  /** Opened from a bill: the payment goes to this bill and is capped at its due. */
  bill?: { id: string; invoiceNumber: string; duePaise: number } | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Record money received against the khata (khata.manage, owner only). From a
 * bill, the payment is allocated to that bill; otherwise the owner may pick an
 * unpaid bill or leave it to the server (oldest unpaid bills first).
 */
export function RecordPaymentDialog({
  shopId,
  customerId,
  customerName,
  balancePaise,
  bill,
  open,
  onOpenChange,
}: RecordPaymentDialogProps) {
  const { notify } = useToast();
  const record = useRecordKhataPaymentMutation(shopId, customerId);
  const [formError, setFormError] = useState<string | null>(null);
  const today = todayIsoDate();
  const defaults: KhataPaymentFormInput = {
    amount: "",
    method: "cash",
    note: "",
    entryDate: today,
    billId: bill?.id ?? "",
  };
  const unpaid = useQuery({
    ...customerQueries.bills(shopId, customerId, { page: 1, pageSize: 50 }),
    enabled: open && !bill,
  });
  const unpaidBills = (unpaid.data?.data ?? []).filter(
    (item) => item.status === "completed" && item.payment.duePaise > 0,
  );

  const form = useForm<KhataPaymentFormInput, unknown, KhataPaymentFormOutput>({
    resolver: (values, context, options) => {
      const chosen = unpaidBills.find((item) => item.id === values.billId);
      const cap = bill ? bill.duePaise : chosen ? chosen.payment.duePaise : balancePaise;
      return zodResolver(khataPaymentFormSchema(cap > 0 ? cap : null))(values, context, options);
    },
    defaultValues: defaults,
  });
  const { errors } = form.formState;

  function close(next: boolean) {
    if (!next) {
      form.reset(defaults);
      setFormError(null);
      record.reset();
    }
    onOpenChange(next);
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const entry = await record.mutateAsync(toKhataPaymentBody(values, today));
      notify(`Payment of ${formatPaise(entry.amountPaise)} recorded for ${customerName}.`);
      close(false);
    } catch (caught) {
      if (
        !applyServerFieldErrors(form.setError, caught, ["amount", "method", "note", "entryDate"])
      ) {
        setFormError(describeApiError(caught).message);
      }
    }
  });

  const fullAmount = bill ? bill.duePaise : balancePaise;

  return (
    <Dialog open={open} onOpenChange={(next) => (record.isPending ? undefined : close(next))}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Record payment</DialogTitle>
          <DialogDescription>
            {customerName} · balance {formatPaise(balancePaise)}
            {bill ? ` · bill ${bill.invoiceNumber} due ${formatPaise(bill.duePaise)}` : ""}
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={onSubmit}
          aria-label="Record payment"
          className="flex flex-col gap-4"
        >
          <div className="flex items-end gap-2">
            <MoneyField
              id="payment-amount"
              label="Amount received"
              labelSuffix="*"
              placeholder="0.00"
              autoFocus
              className="flex-1"
              error={errors.amount?.message}
              {...form.register("amount")}
            />
            {fullAmount > 0 ? (
              <Button
                type="button"
                variant="outline"
                className="mb-[2px] h-12"
                onClick={() =>
                  form.setValue("amount", paiseToRupeesInput(fullAmount), { shouldValidate: true })
                }
              >
                {bill ? "Full due" : "Full balance"}
              </Button>
            ) : null}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              id="payment-method"
              label="Method"
              options={PAYMENT_METHODS.map((method) => ({
                value: method,
                label: PAYMENT_METHOD_LABELS[method],
              }))}
              error={errors.method?.message}
              {...form.register("method")}
            />
            <TextField
              id="payment-date"
              label="Date"
              type="date"
              max={today}
              error={errors.entryDate?.message}
              {...form.register("entryDate")}
            />
          </div>
          {bill ? null : (
            <SelectField
              id="payment-bill"
              label="Apply to bill"
              labelSuffix="(optional)"
              placeholder="Oldest unpaid bills first (automatic)"
              hint={unpaid.isPending ? "Loading unpaid bills…" : undefined}
              options={unpaidBills.map((item) => ({
                value: item.id,
                label: `${item.invoiceNumber} · ${formatIsoDate(item.billDate)} · due ${formatPaise(item.payment.duePaise)}`,
              }))}
              {...form.register("billId")}
            />
          )}
          <TextField
            id="payment-note"
            label="Note"
            labelSuffix="(optional)"
            autoComplete="off"
            placeholder="UPI reference, cheque number…"
            error={errors.note?.message}
            {...form.register("note")}
          />
          {formError ? <FormAlert>{formError}</FormAlert> : null}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => close(false)}
              disabled={record.isPending}
            >
              Cancel
            </Button>
            <SubmitButton pending={record.isPending} pendingLabel="Saving…" className="sm:w-auto">
              <HandCoins aria-hidden="true" />
              Record payment
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
