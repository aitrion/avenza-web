"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ImageUp, Trash2, Wallet } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm, useWatch, type Resolver } from "react-hook-form";

import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { useToast } from "@/components/feedback/toast";
import { FormAlert } from "@/components/forms/form-alert";
import { SwitchField } from "@/components/forms/switch-field";
import { TextField } from "@/components/forms/text-field";
import { Button } from "@/components/ui/button";
import { applyServerFieldErrors } from "@/features/auth/form-errors";
import type { Shop } from "@/features/shops/schemas";
import { describeApiError } from "@/lib/api";

import {
  useDeletePaymentQrMutation,
  useUpdatePaymentSettingsMutation,
  useUploadPaymentQrMutation,
} from "../hooks";
import { readQrFile, validateQrFile } from "../qr-file";
import {
  makePaymentSettingsFormSchema,
  paymentToForm,
  toPaymentBody,
  type PaymentSettingsFormInput,
  type PaymentSettingsFormOutput,
} from "../schemas";
import { CheckoutPreview } from "./checkout-preview";
import { PaymentQrImage, usePaymentQrUrl } from "./payment-qr-image";
import { SettingsSection } from "./settings-section";

const FIELDS = [
  "acceptCash",
  "acceptUpi",
  "acceptBankTransfer",
  "upiId",
  "upiName",
  "bank.accountName",
  "bank.accountNumber",
  "bank.ifsc",
  "bank.bankName",
  "bank.branch",
] as const;

/**
 * Payments (M2 addendum, owner only): which modes customers may use and the
 * details they pay to. Customers pay the shop directly; the shop confirms UPI
 * and bank payments by hand. The QR image uploads and removes immediately; the
 * rest saves with the form.
 */
export function PaymentSection({ shop, canEdit }: { shop: Shop; canEdit: boolean }) {
  const { notify } = useToast();
  const update = useUpdatePaymentSettingsMutation(shop.id);
  const [error, setError] = useState<string | null>(null);
  const { hasQrImage } = shop.settings.payment;

  // The UPI rule depends on whether a QR image exists, which changes without a
  // re-mount (upload/remove), so the resolver reads the latest value.
  const hasQrRef = useRef(hasQrImage);
  useEffect(() => {
    hasQrRef.current = hasQrImage;
  }, [hasQrImage]);
  const resolver = useMemo<Resolver<PaymentSettingsFormInput, unknown, PaymentSettingsFormOutput>>(
    () => (formValues, context, options) =>
      zodResolver(makePaymentSettingsFormSchema(hasQrRef.current))(formValues, context, options),
    [],
  );

  const form = useForm<PaymentSettingsFormInput, unknown, PaymentSettingsFormOutput>({
    resolver,
    defaultValues: paymentToForm(shop),
  });
  const { errors, isDirty } = form.formState;
  const values = useWatch({ control: form.control }) as PaymentSettingsFormInput;
  const qr = usePaymentQrUrl(shop.id, shop.updatedAt, hasQrImage);

  const onSubmit = form.handleSubmit(async (formValues) => {
    setError(null);
    try {
      const saved = await update.mutateAsync(toPaymentBody(formValues));
      form.reset(paymentToForm(saved));
      notify("Payment details saved. Customers see them at checkout.");
    } catch (caught) {
      if (!applyServerFieldErrors(form.setError, caught, FIELDS)) {
        setError(describeApiError(caught).message);
      }
    }
  });

  return (
    <SettingsSection
      id="settings-payment"
      icon={Wallet}
      title="Payments"
      hint="How customers can pay you for online orders. Money goes straight to you."
      canEdit={canEdit}
      readOnlyNote="Only the shop owner can change payment details."
      onSubmit={onSubmit}
      pending={update.isPending}
      dirty={isDirty}
      onReset={() => {
        form.reset(paymentToForm(shop));
        setError(null);
      }}
      error={error}
      saveLabel="Save payment details"
      preview={<CheckoutPreview shopName={shop.name} values={values} qrImageUrl={qr.url} />}
    >
      <div className="space-y-3">
        <p className="text-sm font-semibold text-foreground">Accepted payment modes</p>
        {(
          [
            {
              name: "acceptCash",
              label: "Cash",
              description: "Customers pay at the shop on pickup, or cash on delivery.",
            },
            {
              name: "acceptUpi",
              label: "UPI",
              description: "Customers scan your QR or pay your UPI ID from their own app.",
            },
            {
              name: "acceptBankTransfer",
              label: "Bank transfer",
              description: "Customers transfer to your account by NEFT, IMPS or RTGS.",
            },
          ] as const
        ).map((mode) => (
          <Controller
            key={mode.name}
            control={form.control}
            name={mode.name}
            render={({ field }) => (
              <SwitchField
                id={`payment-${mode.name}`}
                label={mode.label}
                description={mode.description}
                checked={field.value}
                onCheckedChange={field.onChange}
                disabled={!canEdit}
              />
            )}
          />
        ))}
      </div>

      <div className="space-y-5 border-t border-slate-100 pt-5">
        <p className="text-sm font-semibold text-foreground">UPI</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            id="payment-upi-id"
            label="UPI ID"
            labelSuffix={values.acceptUpi && !hasQrImage ? "*" : "(optional)"}
            placeholder="e.g. sharmastore@okaxis"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            inputClassName="font-mono"
            error={errors.upiId?.message}
            {...form.register("upiId")}
          />
          <TextField
            id="payment-upi-name"
            label="Payee name"
            labelSuffix="(optional)"
            placeholder={shop.name}
            hint="The name customers see in their UPI app."
            error={errors.upiName?.message}
            {...form.register("upiName")}
          />
        </div>
        <QrUploader shop={shop} canEdit={canEdit} qrUrl={qr.url} qrLoading={qr.isLoading} />
      </div>

      <div className="space-y-5 border-t border-slate-100 pt-5">
        <div>
          <p className="text-sm font-semibold text-foreground">Bank account</p>
          <p className="text-sm text-muted-foreground">
            Leave every bank field empty to remove the account.
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            id="payment-bank-name-holder"
            label="Account holder name"
            autoComplete="off"
            error={errors.bank?.accountName?.message}
            className="sm:col-span-2"
            {...form.register("bank.accountName")}
          />
          <TextField
            id="payment-bank-account"
            label="Account number"
            inputMode="numeric"
            autoComplete="off"
            spellCheck={false}
            inputClassName="font-mono"
            error={errors.bank?.accountNumber?.message}
            {...form.register("bank.accountNumber")}
          />
          <TextField
            id="payment-bank-account-confirm"
            label="Confirm account number"
            inputMode="numeric"
            autoComplete="off"
            spellCheck={false}
            inputClassName="font-mono"
            onPaste={(event) => event.preventDefault()}
            hint="Type it again to avoid mistakes."
            error={errors.bank?.confirmAccountNumber?.message}
            {...form.register("bank.confirmAccountNumber")}
          />
          <TextField
            id="payment-bank-ifsc"
            label="IFSC"
            maxLength={11}
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="e.g. HDFC0001234"
            inputClassName="font-mono uppercase"
            error={errors.bank?.ifsc?.message}
            {...form.register("bank.ifsc")}
          />
          <TextField
            id="payment-bank-bank-name"
            label="Bank name"
            error={errors.bank?.bankName?.message}
            {...form.register("bank.bankName")}
          />
          <TextField
            id="payment-bank-branch"
            label="Branch"
            labelSuffix="(optional)"
            error={errors.bank?.branch?.message}
            {...form.register("bank.branch")}
          />
        </div>
      </div>
    </SettingsSection>
  );
}

/** Upload, replace or remove the UPI QR image (PUT / DELETE …/settings/payment/qr). */
function QrUploader({
  shop,
  canEdit,
  qrUrl,
  qrLoading,
}: {
  shop: Shop;
  canEdit: boolean;
  qrUrl: string | null;
  qrLoading: boolean;
}) {
  const { notify } = useToast();
  const upload = useUploadPaymentQrMutation(shop.id);
  const remove = useDeletePaymentQrMutation(shop.id);
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const { hasQrImage } = shop.settings.payment;

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    const problem = validateQrFile(file);
    if (problem) {
      setError(problem);
      return;
    }
    try {
      await upload.mutateAsync(await readQrFile(file));
      notify("QR code uploaded.");
    } catch (caught) {
      setError(
        describeApiError(caught, {
          validation_failed:
            "That image couldn't be used. Upload a PNG, JPEG or WebP of 300 KB or less.",
          payload_too_large: "That image is too large. Use one of 300 KB or less.",
          unsupported_media_type: "Choose a PNG, JPEG or WebP image.",
        }).message,
      );
    }
  }

  async function onRemove() {
    setError(null);
    try {
      await remove.mutateAsync();
      notify("QR code removed.");
      setConfirmRemove(false);
    } catch (caught) {
      setError(describeApiError(caught).message);
      setConfirmRemove(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex size-28 shrink-0 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50">
          {hasQrImage && qrUrl ? (
            <PaymentQrImage url={qrUrl} alt="Your uploaded UPI QR code" size={104} />
          ) : (
            <span className="px-2 text-center text-xs text-muted-foreground">
              {hasQrImage && qrLoading ? "Loading…" : hasQrImage ? "QR uploaded" : "No QR image"}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground">UPI QR code image</p>
          <p className="text-sm text-muted-foreground">
            Optional. Upload the QR from your UPI or bank app (PNG, JPEG or WebP, up to 300 KB).
            Without one, a QR is made from your UPI ID.
          </p>
          {canEdit ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <input
                ref={inputRef}
                id="payment-qr-file"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                aria-label="Choose a UPI QR code image"
                onChange={(event) => {
                  void onFile(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={upload.isPending}
                aria-busy={upload.isPending || undefined}
                onClick={() => inputRef.current?.click()}
              >
                <ImageUp aria-hidden="true" />
                {upload.isPending
                  ? "Uploading…"
                  : hasQrImage
                    ? "Replace QR image"
                    : "Upload QR image"}
              </Button>
              {hasQrImage ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-destructive"
                  onClick={() => setConfirmRemove(true)}
                >
                  <Trash2 aria-hidden="true" />
                  Remove
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
      {error ? <FormAlert className="mt-3">{error}</FormAlert> : null}
      <ConfirmDialog
        open={confirmRemove}
        onOpenChange={setConfirmRemove}
        title="Remove the QR image?"
        description="Customers will see a QR made from your UPI ID instead, if you have one."
        confirmLabel="Remove QR image"
        pendingLabel="Removing…"
        destructive
        pending={remove.isPending}
        onConfirm={() => void onRemove()}
      />
    </div>
  );
}
