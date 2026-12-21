"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { useToast } from "@/components/feedback/toast";
import { TextareaField } from "@/components/forms/textarea-field";
import { describeApiError } from "@/lib/api";
import { formatIsoDate } from "@/lib/format/date";
import { formatPaise } from "@/lib/format/money";

import { useReverseKhataEntryMutation } from "../hooks";
import {
  khataEntryLabel,
  reverseEntryFormSchema,
  type KhataEntry,
  type ReverseEntryFormValues,
} from "../schemas";

interface ReverseEntryDialogProps {
  shopId: string;
  entry: KhataEntry | null;
  onOpenChange: (open: boolean) => void;
}

/**
 * Reverse a manual debit or a payment (khata.manage). Entries are never
 * deleted: the server adds a reversal entry that undoes this one.
 */
export function ReverseEntryDialog({ shopId, entry, onOpenChange }: ReverseEntryDialogProps) {
  const { notify } = useToast();
  const reverse = useReverseKhataEntryMutation(shopId);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<ReverseEntryFormValues>({
    resolver: zodResolver(reverseEntryFormSchema),
    defaultValues: { reason: "" },
  });

  function close(next: boolean) {
    if (!next) {
      form.reset({ reason: "" });
      setError(null);
      reverse.reset();
    }
    onOpenChange(next);
  }

  const onSubmit = form.handleSubmit(async ({ reason }) => {
    if (!entry) return;
    setError(null);
    try {
      await reverse.mutateAsync({ entryId: entry.id, body: { reason } });
      notify("Entry reversed.");
      close(false);
    } catch (caught) {
      setError(describeApiError(caught).message);
    }
  });

  return (
    <ConfirmDialog
      open={entry !== null}
      onOpenChange={close}
      title="Reverse this entry?"
      description={
        entry
          ? `${khataEntryLabel(entry)} of ${formatPaise(entry.amountPaise)} on ${formatIsoDate(entry.entryDate)}. A reversal entry is added and the balance is corrected; the original stays in the ledger.`
          : ""
      }
      confirmLabel="Reverse entry"
      pendingLabel="Reversing…"
      destructive
      pending={reverse.isPending}
      error={error}
      onConfirm={() => undefined}
      formId="reverse-entry-form"
    >
      <form id="reverse-entry-form" noValidate onSubmit={onSubmit}>
        <TextareaField
          id="reverse-reason"
          label="Reason"
          labelSuffix="*"
          rows={2}
          autoFocus
          error={form.formState.errors.reason?.message}
          {...form.register("reason")}
        />
      </form>
    </ConfirmDialog>
  );
}
