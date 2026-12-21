"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FilePlus2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { useToast } from "@/components/feedback/toast";
import { FormAlert } from "@/components/forms/form-alert";
import { MoneyField } from "@/components/forms/money-field";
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
import { describeApiError } from "@/lib/api";
import { todayIsoDate } from "@/lib/format/date";
import { formatPaise } from "@/lib/format/money";

import { useAddKhataDebitMutation } from "../hooks";
import {
  khataDebitFormSchema,
  toKhataDebitBody,
  type KhataDebitFormInput,
  type KhataDebitFormOutput,
} from "../schemas";

interface AddDebitDialogProps {
  shopId: string;
  customerId: string;
  customerName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** A manual credit sale (khata debit without a bill), khata.manage only. */
export function AddDebitDialog({
  shopId,
  customerId,
  customerName,
  open,
  onOpenChange,
}: AddDebitDialogProps) {
  const { notify } = useToast();
  const add = useAddKhataDebitMutation(shopId, customerId);
  const [formError, setFormError] = useState<string | null>(null);
  const today = todayIsoDate();
  const defaults: KhataDebitFormInput = { amount: "", note: "", entryDate: today };
  const form = useForm<KhataDebitFormInput, unknown, KhataDebitFormOutput>({
    resolver: zodResolver(khataDebitFormSchema),
    defaultValues: defaults,
  });
  const { errors } = form.formState;

  function close(next: boolean) {
    if (!next) {
      form.reset(defaults);
      setFormError(null);
      add.reset();
    }
    onOpenChange(next);
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const entry = await add.mutateAsync(toKhataDebitBody(values, today));
      notify(`Credit of ${formatPaise(entry.amountPaise)} added for ${customerName}.`);
      close(false);
    } catch (caught) {
      if (!applyServerFieldErrors(form.setError, caught, ["amount", "note", "entryDate"])) {
        setFormError(describeApiError(caught).message);
      }
    }
  });

  return (
    <Dialog open={open} onOpenChange={(next) => (add.isPending ? undefined : close(next))}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add credit</DialogTitle>
          <DialogDescription>
            {customerName}. Goods given on credit without a bill raise the balance they owe.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={onSubmit}
          aria-label="Add credit"
          className="flex flex-col gap-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <MoneyField
              id="debit-amount"
              label="Amount"
              labelSuffix="*"
              placeholder="0.00"
              autoFocus
              error={errors.amount?.message}
              {...form.register("amount")}
            />
            <TextField
              id="debit-date"
              label="Date"
              type="date"
              max={today}
              error={errors.entryDate?.message}
              {...form.register("entryDate")}
            />
          </div>
          <TextField
            id="debit-note"
            label="What was given"
            labelSuffix="*"
            autoComplete="off"
            placeholder="e.g. 5 kg rice, 2 l oil"
            error={errors.note?.message}
            {...form.register("note")}
          />
          {formError ? <FormAlert>{formError}</FormAlert> : null}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => close(false)}
              disabled={add.isPending}
            >
              Cancel
            </Button>
            <SubmitButton pending={add.isPending} pendingLabel="Saving…" className="sm:w-auto">
              <FilePlus2 aria-hidden="true" />
              Add credit
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
