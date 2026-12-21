"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { useToast } from "@/components/feedback/toast";
import { TextareaField } from "@/components/forms/textarea-field";
import { describeApiError } from "@/lib/api";

import { useSuspendShopMutation } from "../hooks";
import { suspendShopFormSchema, type SuspendShopFormValues } from "../schemas";

interface SuspendShopDialogProps {
  shopId: string;
  shopName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Suspends a shop with a required reason (POST /admin/shops/{id}/suspend). Staff
 * lose access on their next request and the shop leaves the marketplace.
 */
export function SuspendShopDialog({
  shopId,
  shopName,
  open,
  onOpenChange,
}: SuspendShopDialogProps) {
  const { notify } = useToast();
  const suspend = useSuspendShopMutation(shopId);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<SuspendShopFormValues>({
    resolver: zodResolver(suspendShopFormSchema),
    defaultValues: { reason: "" },
  });

  function close(next: boolean) {
    if (!next) {
      form.reset();
      setError(null);
    }
    onOpenChange(next);
  }

  const onSubmit = form.handleSubmit(async ({ reason }) => {
    setError(null);
    try {
      await suspend.mutateAsync(reason);
      notify(`${shopName} is suspended.`);
      close(false);
    } catch (caught) {
      setError(
        describeApiError(caught, {
          invalid_state_transition: "This shop is already suspended. Refresh to see its status.",
        }).message,
      );
    }
  });

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={close}
      title={`Suspend ${shopName}?`}
      description="The owner and employees lose access straight away and the shop is hidden from customers. You can activate it again at any time."
      confirmLabel="Suspend shop"
      pendingLabel="Suspending…"
      destructive
      pending={suspend.isPending}
      error={error}
      onConfirm={() => void onSubmit()}
      formId="suspend-shop-form"
    >
      <form id="suspend-shop-form" noValidate onSubmit={onSubmit}>
        <TextareaField
          id="suspend-reason"
          label="Reason"
          labelSuffix="*"
          placeholder="e.g. Subscription unpaid since November"
          hint="Recorded in the audit log and shown on the shop's page."
          error={form.formState.errors.reason?.message}
          {...form.register("reason")}
        />
      </form>
    </ConfirmDialog>
  );
}
