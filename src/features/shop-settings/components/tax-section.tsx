"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Percent } from "lucide-react";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";

import { useToast } from "@/components/feedback/toast";
import { SelectField } from "@/components/forms/select-field";
import { SwitchField } from "@/components/forms/switch-field";
import { TextField } from "@/components/forms/text-field";
import { applyServerFieldErrors } from "@/features/auth/form-errors";
import type { Shop } from "@/features/shops/schemas";
import { describeApiError } from "@/lib/api";
import { GST_RATE_PERCENTS } from "@/lib/constants/gst";

import { useUpdateTaxSettingsMutation } from "../hooks";
import {
  taxSettingsFormSchema,
  taxToForm,
  toTaxBody,
  type TaxSettingsFormInput,
  type TaxSettingsFormOutput,
} from "../schemas";
import { SettingsSection } from "./settings-section";

/** GST registration, GSTIN, inclusive pricing and the default GST slab (PATCH …/settings/tax). */
export function TaxSection({ shop, canEdit }: { shop: Shop; canEdit: boolean }) {
  const { notify } = useToast();
  const update = useUpdateTaxSettingsMutation(shop.id);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<TaxSettingsFormInput, unknown, TaxSettingsFormOutput>({
    resolver: zodResolver(taxSettingsFormSchema),
    defaultValues: taxToForm(shop),
  });
  const { errors, isDirty } = form.formState;
  const [registered, currentRate] = useWatch({
    control: form.control,
    name: ["gstRegistered", "defaultTaxRate"],
  });

  const rateOptions = GST_RATE_PERCENTS.map((rate) => ({ value: String(rate), label: `${rate}%` }));
  if (!rateOptions.some((option) => option.value === currentRate)) {
    rateOptions.push({ value: currentRate, label: `${currentRate}% (current)` });
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    try {
      const saved = await update.mutateAsync(toTaxBody(values));
      form.reset(taxToForm(saved));
      notify("GST and tax settings saved. New bills use them.");
    } catch (caught) {
      if (!applyServerFieldErrors(form.setError, caught, ["gstin", "gstRegistered"])) {
        setError(describeApiError(caught).message);
      }
    }
  });

  return (
    <SettingsSection
      id="settings-tax"
      icon={Percent}
      title="GST and tax"
      hint="How tax is worked out on your bills. Bills already made keep their tax."
      canEdit={canEdit}
      onSubmit={onSubmit}
      pending={update.isPending}
      dirty={isDirty}
      onReset={() => {
        form.reset(taxToForm(shop));
        setError(null);
      }}
      error={error}
      saveLabel="Save GST settings"
    >
      <Controller
        control={form.control}
        name="gstRegistered"
        render={({ field }) => (
          <SwitchField
            id="tax-registered"
            label="GST registered"
            description="Bills show GST (CGST and SGST). Turn off if your shop isn't registered: no GST is charged."
            checked={field.value}
            onCheckedChange={field.onChange}
            disabled={!canEdit}
          />
        )}
      />
      <TextField
        id="tax-gstin"
        label="GSTIN"
        labelSuffix={registered ? "*" : "(optional)"}
        autoCapitalize="characters"
        spellCheck={false}
        maxLength={15}
        placeholder="15 characters, e.g. 27ABCDE1234F1Z5"
        inputClassName="font-mono uppercase"
        error={errors.gstin?.message}
        {...form.register("gstin")}
      />
      <Controller
        control={form.control}
        name="pricesIncludeTax"
        render={({ field }) => (
          <SwitchField
            id="tax-inclusive"
            label="Prices include GST"
            description="On: the selling price already contains GST (common for retail). Off: GST is added on top."
            checked={field.value}
            onCheckedChange={field.onChange}
            disabled={!canEdit}
          />
        )}
      />
      <SelectField
        id="tax-default-rate"
        label="Default GST rate for new products"
        options={rateOptions}
        hint="Each product can have its own rate."
        error={errors.defaultTaxRate?.message}
        className="sm:max-w-xs"
        {...form.register("defaultTaxRate")}
      />
    </SettingsSection>
  );
}
