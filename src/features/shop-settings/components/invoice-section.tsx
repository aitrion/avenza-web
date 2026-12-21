"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FileText } from "lucide-react";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";

import { CardTitle, DashCard } from "@/components/dashboard";
import { useToast } from "@/components/feedback/toast";
import { SwitchField } from "@/components/forms/switch-field";
import { TextareaField } from "@/components/forms/textarea-field";
import { TextField } from "@/components/forms/text-field";
import { applyServerFieldErrors } from "@/features/auth/form-errors";
import type { Shop } from "@/features/shops/schemas";
import { describeApiError } from "@/lib/api";
import { bpsToPercent } from "@/lib/constants/gst";

import { useUpdateInvoiceSettingsMutation } from "../hooks";
import {
  invoiceSettingsFormSchema,
  invoiceToForm,
  toInvoiceBody,
  type InvoiceSettingsFormInput,
  type InvoiceSettingsFormOutput,
} from "../schemas";
import { SettingsSection } from "./settings-section";

const FIELDS = ["prefix", "footerNote", "termsText", "showGstBreakup"] as const;

/** Invoice prefix, footer note, terms and GST breakup, with a live header preview. */
export function InvoiceSection({ shop, canEdit }: { shop: Shop; canEdit: boolean }) {
  const { notify } = useToast();
  const update = useUpdateInvoiceSettingsMutation(shop.id);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<InvoiceSettingsFormInput, unknown, InvoiceSettingsFormOutput>({
    resolver: zodResolver(invoiceSettingsFormSchema),
    defaultValues: invoiceToForm(shop),
  });
  const { errors, isDirty } = form.formState;
  const preview = useWatch({ control: form.control }) as InvoiceSettingsFormInput;

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    try {
      const saved = await update.mutateAsync(toInvoiceBody(values));
      form.reset(invoiceToForm(saved));
      notify("Invoice settings saved. New bills use them.");
    } catch (caught) {
      if (!applyServerFieldErrors(form.setError, caught, FIELDS)) {
        setError(describeApiError(caught).message);
      }
    }
  });

  return (
    <SettingsSection
      id="settings-invoice"
      icon={FileText}
      title="Invoice"
      hint="How your A4 invoices look. Bills already made keep the details they were made with."
      canEdit={canEdit}
      onSubmit={onSubmit}
      pending={update.isPending}
      dirty={isDirty}
      onReset={() => {
        form.reset(invoiceToForm(shop));
        setError(null);
      }}
      error={error}
      saveLabel="Save invoice settings"
      preview={<InvoicePreview shop={shop} values={preview} />}
    >
      <TextField
        id="invoice-prefix"
        label="Invoice number prefix"
        labelSuffix="*"
        maxLength={10}
        autoCapitalize="characters"
        spellCheck={false}
        inputClassName="font-mono uppercase"
        hint="Starts every invoice number, e.g. INV/2026-27/00042."
        error={errors.prefix?.message}
        className="sm:max-w-xs"
        {...form.register("prefix")}
      />
      <TextField
        id="invoice-footer"
        label="Footer note"
        labelSuffix="(optional)"
        maxLength={200}
        placeholder="e.g. Thank you for shopping with us!"
        error={errors.footerNote?.message}
        {...form.register("footerNote")}
      />
      <TextareaField
        id="invoice-terms"
        label="Terms and conditions"
        labelSuffix="(optional)"
        maxLength={1000}
        rows={4}
        placeholder="e.g. Goods once sold will not be taken back."
        error={errors.termsText?.message}
        {...form.register("termsText")}
      />
      <Controller
        control={form.control}
        name="showGstBreakup"
        render={({ field }) => (
          <SwitchField
            id="invoice-gst-breakup"
            label="Show GST breakup"
            description="Print a rate-wise CGST and SGST table under the items."
            checked={field.value}
            onCheckedChange={field.onChange}
            disabled={!canEdit}
          />
        )}
      />
    </SettingsSection>
  );
}

/**
 * A sample of the invoice header and footer with the values being typed. It
 * shows no amounts: real bills are computed by the server.
 */
function InvoicePreview({ shop, values }: { shop: Shop; values: InvoiceSettingsFormInput }) {
  const prefix = (values.prefix ?? "").trim().toUpperCase() || "INV";
  const { address } = shop;
  const registered = shop.settings.tax.gstRegistered;
  const halfRate = bpsToPercent(shop.settings.tax.defaultTaxRateBps) / 2;

  return (
    <DashCard aria-labelledby="invoice-preview-title" className="bg-slate-50/60">
      <CardTitle
        id="invoice-preview-title"
        title="Preview"
        hint="A sample of the top and bottom of your invoice"
      />
      <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white text-xs text-slate-800 shadow-sm">
        <div className="h-1.5 bg-linear-to-r from-primary to-brand-secondary" aria-hidden="true" />
        <div className="flex items-start justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="text-base font-bold break-words text-slate-900">{shop.name}</p>
            <p className="mt-0.5 text-slate-600">
              {[address.line1, address.line2, address.city].filter(Boolean).join(", ")}
            </p>
            <p className="text-slate-600">
              {address.district}, {address.state} {address.pinCode}
            </p>
            {shop.contact.phone ? <p className="text-slate-600">Ph: {shop.contact.phone}</p> : null}
            {registered && shop.gstin ? (
              <p className="mt-1 font-mono font-semibold">GSTIN {shop.gstin}</p>
            ) : null}
          </div>
          <div className="shrink-0 text-right">
            <p className="font-bold tracking-wide text-primary-dark uppercase">
              {registered ? "Tax invoice" : "Invoice"}
            </p>
            <p className="mt-1 text-slate-600">Invoice no.</p>
            <p className="font-mono font-semibold" data-testid="invoice-preview-number">
              {prefix}/2026-27/00001
            </p>
          </div>
        </div>
        <div className="mx-4 border-y border-dashed border-slate-200 py-3 text-center text-slate-500">
          Items and totals appear here
        </div>
        {registered && values.showGstBreakup ? (
          <p className="mx-4 mt-3 rounded-md bg-slate-50 px-2 py-1.5 text-slate-600">
            GST breakup: CGST {halfRate}% + SGST {halfRate}% (example)
          </p>
        ) : null}
        <div className="space-y-2 p-4">
          {values.termsText?.trim() ? (
            <div>
              <p className="font-semibold">Terms and conditions</p>
              <p className="whitespace-pre-line text-slate-600">{values.termsText.trim()}</p>
            </div>
          ) : null}
          {values.footerNote?.trim() ? (
            <p className="text-center font-medium text-slate-700">{values.footerNote.trim()}</p>
          ) : null}
          {!values.termsText?.trim() && !values.footerNote?.trim() ? (
            <p className="text-center text-slate-400">
              Add a footer note or terms to show them here.
            </p>
          ) : null}
        </div>
      </div>
    </DashCard>
  );
}
