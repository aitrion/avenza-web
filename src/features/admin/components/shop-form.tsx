"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, CalendarRange, MapPin, Save, UserRound } from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";

import { CardTitle, DashCard } from "@/components/dashboard";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { TextField } from "@/components/forms/text-field";
import { Button } from "@/components/ui/button";
import { applyServerFieldErrors } from "@/features/auth/form-errors";
import { AddressFields } from "@/features/shops/components/address-fields";
import { LocationFields } from "@/features/shops/components/location-fields";
import { describeApiError } from "@/lib/api";
import { BUSINESS_TYPE_SUGGESTIONS } from "@/lib/constants/business-types";
import { addDaysToIsoDate } from "@/lib/format/date";

import { shopFormSchema, type ShopFormInput, type ShopFormOutput } from "../schemas";

/** Backend field paths the form can show errors for (they mirror the API body). */
const SERVER_FIELDS = [
  "name",
  "ownerName",
  "owner.email",
  "owner.phone",
  "contact.phone",
  "contact.email",
  "gstin",
  "businessType",
  "address.line1",
  "address.line2",
  "address.city",
  "address.district",
  "address.state",
  "address.pinCode",
  "location.lat",
  "location.lng",
  "validFrom",
  "validTo",
] as const;

interface ShopFormProps {
  mode: "create" | "edit";
  defaultValues: ShopFormInput;
  /** Saves; rejects with the API error so the form can place it. */
  onSubmit: (values: ShopFormOutput) => Promise<void>;
  onCancel: () => void;
  /** Hint under the validity dates, e.g. the platform default. */
  validityHint?: string;
}

/**
 * Onboard a shop or edit one (V1 plan §1, D9). Sections follow the paper form an
 * operator fills in: shop, owner (who gets the invitation), address, location,
 * validity. Mandatory fields carry "*". In edit mode the owner's login email
 * and phone are read-only: they belong to the owner's account.
 */
export function ShopForm({ mode, defaultValues, onSubmit, onCancel, validityHint }: ShopFormProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ShopFormInput, unknown, ShopFormOutput>({
    resolver: zodResolver(shopFormSchema),
    defaultValues,
  });
  const {
    register,
    formState: { errors, isSubmitting },
  } = form;
  const editing = mode === "edit";

  const submit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await onSubmit(values);
    } catch (error) {
      const info = describeApiError(error, {
        email_taken: "This email already belongs to another shop owner or account.",
      });
      if (info.code === "phone_taken") {
        form.setError(
          "owner.phone",
          { type: "server", message: info.message },
          { shouldFocus: true },
        );
        return;
      }
      if (info.code === "email_taken") {
        form.setError(
          "owner.email",
          { type: "server", message: info.message },
          { shouldFocus: true },
        );
        return;
      }
      if (!applyServerFieldErrors(form.setError, error, SERVER_FIELDS)) {
        setFormError(info.message + (info.requestId ? ` (Reference: ${info.requestId})` : ""));
      }
    }
  });

  const validFrom = useWatch({ control: form.control, name: "validFrom" });

  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={submit}
        className="space-y-4 sm:space-y-6"
        aria-label={editing ? "Edit shop" : "Onboard shop"}
      >
        <p className="text-sm text-muted-foreground">
          Fields marked <span aria-hidden="true">*</span>
          <span className="sr-only">with an asterisk</span> are required.
        </p>

        <FormSection
          icon={Building2}
          title="Shop"
          hint="How the shop appears to customers and on bills."
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              id="shop-name"
              label="Shop name"
              labelSuffix="*"
              autoComplete="organization"
              error={errors.name?.message}
              className="sm:col-span-2"
              {...register("name")}
            />
            <TextField
              id="shop-business-type"
              label="Business type"
              labelSuffix="(optional)"
              list="shop-business-types"
              placeholder="e.g. Grocery and kirana"
              error={errors.businessType?.message}
              {...register("businessType")}
            />
            <datalist id="shop-business-types">
              {BUSINESS_TYPE_SUGGESTIONS.map((type) => (
                <option key={type} value={type} />
              ))}
            </datalist>
            <TextField
              id="shop-gstin"
              label="GST number (GSTIN)"
              labelSuffix="(optional)"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={15}
              placeholder="15 characters, e.g. 27ABCDE1234F1Z5"
              inputClassName="font-mono uppercase"
              error={errors.gstin?.message}
              {...register("gstin")}
            />
            <TextField
              id="shop-contact-phone"
              label="Shop phone"
              labelSuffix="(optional)"
              type="tel"
              inputMode="tel"
              error={errors.contact?.phone?.message}
              {...register("contact.phone")}
            />
            <TextField
              id="shop-contact-email"
              label="Shop email"
              labelSuffix="(optional)"
              type="email"
              inputMode="email"
              error={errors.contact?.email?.message}
              {...register("contact.email")}
            />
          </div>
        </FormSection>

        <FormSection
          icon={UserRound}
          title="Owner"
          hint={
            editing
              ? "The owner's login email and phone belong to their account and can't be changed here."
              : "We email the owner an invitation to set their password (valid for 7 days)."
          }
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              id="shop-owner-name"
              label="Owner name"
              labelSuffix="*"
              autoComplete="off"
              error={errors.ownerName?.message}
              className="sm:col-span-2"
              {...register("ownerName")}
            />
            <TextField
              id="shop-owner-email"
              label="Owner email"
              labelSuffix={editing ? undefined : "*"}
              type="email"
              inputMode="email"
              autoComplete="off"
              readOnly={editing}
              hint={editing ? undefined : "The invitation is sent here. It becomes their login."}
              error={errors.owner?.email?.message}
              {...register("owner.email")}
            />
            <TextField
              id="shop-owner-phone"
              label="Owner mobile"
              labelSuffix={editing ? undefined : "(optional)"}
              type="tel"
              inputMode="tel"
              autoComplete="off"
              readOnly={editing}
              hint={editing ? undefined : "Lets the owner sign in with their phone too."}
              error={errors.owner?.phone?.message}
              {...register("owner.phone")}
            />
          </div>
        </FormSection>

        <FormSection
          icon={MapPin}
          title="Address and location"
          hint="Customers find shops by PIN code."
        >
          <AddressFields idPrefix="shop-address" />
          <div className="mt-6 border-t border-slate-100 pt-5">
            <p className="mb-3 text-sm font-semibold text-foreground">Map location</p>
            <LocationFields idPrefix="shop-location" />
          </div>
        </FormSection>

        <FormSection
          icon={CalendarRange}
          title="Validity"
          hint="Outside these dates the shop's staff can't work in it and it's hidden from the marketplace."
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              id="shop-valid-from"
              label="Valid from"
              labelSuffix="*"
              type="date"
              error={errors.validFrom?.message}
              {...register("validFrom")}
            />
            <TextField
              id="shop-valid-to"
              label="Valid to"
              labelSuffix="*"
              type="date"
              min={validFrom || undefined}
              hint={validityHint}
              error={errors.validTo?.message}
              {...register("validTo")}
            />
          </div>
          {validFrom ? (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted-foreground">Set end date:</span>
              {[
                { days: 30, label: "1 month" },
                { days: 90, label: "3 months" },
                { days: 365, label: "1 year" },
              ].map((option) => (
                <Button
                  key={option.days}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    form.setValue("validTo", addDaysToIsoDate(validFrom, option.days), {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                >
                  {option.label}
                </Button>
              ))}
            </div>
          ) : null}
        </FormSection>

        {formError ? <FormAlert>{formError}</FormAlert> : null}

        <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 flex flex-col-reverse gap-2 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur sm:flex-row sm:justify-end lg:bottom-4">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <SubmitButton
            pending={isSubmitting}
            pendingLabel={editing ? "Saving…" : "Onboarding…"}
            className="sm:w-auto"
          >
            <Save aria-hidden="true" />
            {editing ? "Save changes" : "Onboard and send invite"}
          </SubmitButton>
        </div>
      </form>
    </FormProvider>
  );
}

function FormSection({
  icon: Icon,
  title,
  hint,
  children,
}: {
  icon: typeof Building2;
  title: string;
  hint: string;
  children: ReactNode;
}) {
  const id = `section-${title.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  return (
    <DashCard aria-labelledby={id}>
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-primary-dark">
          <Icon aria-hidden="true" className="size-5" />
        </span>
        <CardTitle id={id} title={title} hint={hint} />
      </div>
      <div className="mt-5">{children}</div>
    </DashCard>
  );
}
