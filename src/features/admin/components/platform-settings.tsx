"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { KeyRound, Save, Settings, SlidersHorizontal, UserRound } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";

import { CardTitle, DashCard } from "@/components/dashboard";
import { useToast } from "@/components/feedback/toast";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { SwitchField } from "@/components/forms/switch-field";
import { TextField } from "@/components/forms/text-field";
import { PageHeader } from "@/components/layout/page-header";
import { LoadingState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { ChangePasswordForm } from "@/features/auth/components/change-password-form";
import { ProfileForm } from "@/features/auth/components/profile-form";
import { applyServerFieldErrors } from "@/features/auth/form-errors";
import { useMe } from "@/features/auth/hooks";
import { describeApiError } from "@/lib/api";
import { formatDateTime } from "@/lib/format/date";

import { useUpdateSettingsMutation } from "../hooks";
import { adminQueries } from "../queries";
import {
  platformSettingsFormSchema,
  settingsToForm,
  toSettingsBody,
  type PlatformSettings,
  type PlatformSettingsFormInput,
  type PlatformSettingsFormOutput,
} from "../schemas";

/** /platform-admin/settings: platform options, and the super admin's own account. */
export function PlatformSettingsPage() {
  const settings = useQuery(adminQueries.settings());
  const me = useMe();

  return (
    <div className="space-y-5">
      <PageHeader
        icon={Settings}
        title="Settings"
        description="Platform-wide options and your own Super Admin account."
      />
      <div className="grid items-start gap-4 sm:gap-6 xl:grid-cols-2">
        <DashCard aria-labelledby="platform-settings-title">
          <SectionTitle
            id="platform-settings-title"
            icon={SlidersHorizontal}
            title="Platform"
            hint="Applies to every shop and customer."
          />
          <div className="mt-5">
            <QueryState
              query={settings}
              errorTitle="We couldn't load the platform settings"
              loading={<LoadingState label="Loading settings…" rows={5} />}
            >
              {(data) => <PlatformSettingsForm key={data.updatedAt} settings={data} />}
            </QueryState>
          </div>
        </DashCard>

        <div className="space-y-4 sm:space-y-6">
          <DashCard aria-labelledby="my-account-title">
            <SectionTitle
              id="my-account-title"
              icon={UserRound}
              title="My account"
              hint="Your name and the phone number you can sign in with."
            />
            <div className="mt-5">
              {me.data ? <ProfileForm user={me.data} /> : <LoadingState rows={3} />}
            </div>
          </DashCard>
          <DashCard aria-labelledby="my-password-title">
            <SectionTitle
              id="my-password-title"
              icon={KeyRound}
              title="Password"
              hint="Changing it signs you out on your other devices."
            />
            <div className="mt-5">
              <ChangePasswordForm />
            </div>
          </DashCard>
        </div>
      </div>
    </div>
  );
}

function SectionTitle({
  id,
  icon: Icon,
  title,
  hint,
}: {
  id: string;
  icon: typeof Settings;
  title: string;
  hint: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-primary-dark">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <CardTitle id={id} title={title} hint={hint} />
    </div>
  );
}

const SETTINGS_FIELDS = [
  "platformName",
  "supportEmail",
  "supportPhone",
  "defaultValidityDays",
  "marketplaceEnabled",
] as const;

function PlatformSettingsForm({ settings }: { settings: PlatformSettings }) {
  const { notify } = useToast();
  const update = useUpdateSettingsMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const defaults = settingsToForm(settings);
  const form = useForm<PlatformSettingsFormInput, unknown, PlatformSettingsFormOutput>({
    resolver: zodResolver(platformSettingsFormSchema),
    defaultValues: defaults,
  });
  const { errors, isDirty } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await update.mutateAsync(toSettingsBody(values));
      notify("Platform settings saved.");
    } catch (error) {
      if (!applyServerFieldErrors(form.setError, error, SETTINGS_FIELDS)) {
        setFormError(describeApiError(error).message);
      }
    }
  });

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className="flex flex-col gap-5"
      aria-label="Platform settings"
    >
      <TextField
        id="settings-name"
        label="Platform name"
        error={errors.platformName?.message}
        {...form.register("platformName")}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          id="settings-support-email"
          label="Support email"
          labelSuffix="(optional)"
          type="email"
          inputMode="email"
          error={errors.supportEmail?.message}
          {...form.register("supportEmail")}
        />
        <TextField
          id="settings-support-phone"
          label="Support phone"
          labelSuffix="(optional)"
          type="tel"
          inputMode="tel"
          error={errors.supportPhone?.message}
          {...form.register("supportPhone")}
        />
      </div>
      <TextField
        id="settings-validity"
        label="Default shop validity (days)"
        inputMode="numeric"
        hint="New shops are valid from the day they're onboarded for this many days, unless you choose dates."
        error={errors.defaultValidityDays?.message}
        className="sm:max-w-xs"
        {...form.register("defaultValidityDays")}
      />
      <Controller
        control={form.control}
        name="marketplaceEnabled"
        render={({ field }) => (
          <SwitchField
            id="settings-marketplace"
            label="Marketplace open"
            description="When off, customers can't browse shops or place orders. Billing in shops keeps working."
            checked={field.value}
            onCheckedChange={field.onChange}
          />
        )}
      />
      {formError ? <FormAlert>{formError}</FormAlert> : null}
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton
          pending={update.isPending}
          pendingLabel="Saving…"
          disabled={!isDirty}
          className="sm:w-auto"
        >
          <Save aria-hidden="true" />
          Save settings
        </SubmitButton>
        {isDirty && !update.isPending ? (
          <Button type="button" variant="ghost" onClick={() => form.reset(defaults)}>
            Undo changes
          </Button>
        ) : null}
      </div>
      <p className="text-xs text-muted-foreground">
        Last saved {formatDateTime(settings.updatedAt)}
      </p>
    </form>
  );
}
