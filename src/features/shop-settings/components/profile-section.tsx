"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Store } from "lucide-react";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { useToast } from "@/components/feedback/toast";
import { TextField } from "@/components/forms/text-field";
import { applyServerFieldErrors } from "@/features/auth/form-errors";
import { AddressFields } from "@/features/shops/components/address-fields";
import { LocationFields } from "@/features/shops/components/location-fields";
import type { Shop } from "@/features/shops/schemas";
import { describeApiError } from "@/lib/api";
import { BUSINESS_TYPE_SUGGESTIONS } from "@/lib/constants/business-types";

import { useUpdateShopProfileMutation } from "../hooks";
import {
  profileToForm,
  shopProfileFormSchema,
  toProfileBody,
  type ShopProfileFormInput,
  type ShopProfileFormOutput,
} from "../schemas";
import { SettingsSection } from "./settings-section";

const FIELDS = [
  "name",
  "contact.phone",
  "contact.email",
  "businessType",
  "address.line1",
  "address.line2",
  "address.city",
  "address.district",
  "address.state",
  "address.pinCode",
  "location.lat",
  "location.lng",
] as const;

/** Shop profile: name, contact, business type, address and map location (PATCH /shops/{id}). */
export function ProfileSection({ shop, canEdit }: { shop: Shop; canEdit: boolean }) {
  const { notify } = useToast();
  const update = useUpdateShopProfileMutation(shop.id);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<ShopProfileFormInput, unknown, ShopProfileFormOutput>({
    resolver: zodResolver(shopProfileFormSchema),
    defaultValues: profileToForm(shop),
  });
  const { errors, isDirty } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    try {
      const saved = await update.mutateAsync(toProfileBody(values));
      form.reset(profileToForm(saved));
      notify("Shop profile saved.");
    } catch (caught) {
      if (!applyServerFieldErrors(form.setError, caught, FIELDS)) {
        setError(describeApiError(caught).message);
      }
    }
  });

  return (
    <FormProvider {...form}>
      <SettingsSection
        id="settings-profile"
        icon={Store}
        title="Shop profile"
        hint="Shown to customers on the marketplace and printed on your bills."
        canEdit={canEdit}
        onSubmit={onSubmit}
        pending={update.isPending}
        dirty={isDirty}
        onReset={() => {
          form.reset(profileToForm(shop));
          setError(null);
        }}
        error={error}
        saveLabel="Save profile"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            id="profile-shop-name"
            label="Shop name"
            labelSuffix="*"
            error={errors.name?.message}
            className="sm:col-span-2"
            {...form.register("name")}
          />
          <TextField
            id="profile-business-type"
            label="Business type"
            labelSuffix="(optional)"
            list="profile-business-types"
            error={errors.businessType?.message}
            {...form.register("businessType")}
          />
          <datalist id="profile-business-types">
            {BUSINESS_TYPE_SUGGESTIONS.map((type) => (
              <option key={type} value={type} />
            ))}
          </datalist>
          <TextField
            id="profile-owner"
            label="Owner"
            value={shop.ownerName}
            readOnly
            hint="Contact the AVENZA team to change the owner."
          />
          <TextField
            id="profile-phone"
            label="Shop phone"
            labelSuffix="(optional)"
            type="tel"
            inputMode="tel"
            error={errors.contact?.phone?.message}
            {...form.register("contact.phone")}
          />
          <TextField
            id="profile-email"
            label="Shop email"
            labelSuffix="(optional)"
            type="email"
            inputMode="email"
            error={errors.contact?.email?.message}
            {...form.register("contact.email")}
          />
        </div>
        <div className="border-t border-slate-100 pt-5">
          <p className="mb-4 text-sm font-semibold text-foreground">Address</p>
          <AddressFields idPrefix="profile-address" />
        </div>
        <div className="border-t border-slate-100 pt-5">
          <p className="mb-4 text-sm font-semibold text-foreground">Map location</p>
          <LocationFields idPrefix="profile-location" readOnly={!canEdit} />
        </div>
      </SettingsSection>
    </FormProvider>
  );
}
