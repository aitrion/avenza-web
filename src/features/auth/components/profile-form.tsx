"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Save } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { useToast } from "@/components/feedback/toast";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { TextField } from "@/components/forms/text-field";

import { getAuthError } from "../errors";
import { applyServerFieldErrors } from "../form-errors";
import { useUpdateMeMutation } from "../hooks";
import { profileFormSchema, type ProfileFormValues, type User } from "../schemas";

interface ProfileFormProps {
  user: User;
  /** Show the marketplace PIN code (customer profile, M6). */
  withPinCode?: boolean;
  /** Called with the saved user, e.g. to update the PIN code on this device. */
  onSaved?: (user: User) => void;
}

/**
 * Name and phone (and, for customers, the saved PIN code) of the signed-in
 * account (PATCH /me). The email is the account's identity and is shown
 * read-only. Clearing the phone removes it as a sign-in identifier. Only
 * changed fields are sent.
 */
export function ProfileForm({ user, withPinCode = false, onSaved }: ProfileFormProps) {
  const { notify } = useToast();
  const update = useUpdateMeMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const saved: ProfileFormValues = {
    name: user.name,
    phone: user.phone ?? "",
    savedPinCode: user.savedPinCode ?? "",
  };

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    values: saved,
  });
  const { errors, isDirty } = form.formState;

  const onSubmit = form.handleSubmit(async ({ name, phone, savedPinCode }) => {
    setFormError(null);
    try {
      const updated = await update.mutateAsync({
        name,
        // Only send the phone and PIN code when they changed; null removes them.
        ...(phone !== (user.phone ?? "") ? { phone: phone === "" ? null : phone } : {}),
        ...(withPinCode && savedPinCode !== (user.savedPinCode ?? "")
          ? { savedPinCode: savedPinCode === "" ? null : savedPinCode }
          : {}),
      });
      onSaved?.(updated);
      notify("Your details are saved.");
    } catch (error) {
      const info = getAuthError(error, "change-password");
      if (info.code === "phone_taken") {
        form.setError("phone", { type: "server", message: info.message }, { shouldFocus: true });
      } else if (!applyServerFieldErrors(form.setError, error, ["name", "phone", "savedPinCode"])) {
        setFormError(info.message);
      }
    }
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5" aria-label="Your details">
      <TextField
        id="profile-name"
        label="Full name"
        autoComplete="name"
        error={errors.name?.message}
        {...form.register("name")}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          id="profile-email"
          label="Email"
          type="email"
          value={user.email}
          readOnly
          hint="Your sign-in email can't be changed here."
        />
        <TextField
          id="profile-phone"
          label="Mobile number"
          labelSuffix="(optional)"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          hint="You can sign in with this number too."
          error={errors.phone?.message}
          {...form.register("phone")}
        />
      </div>
      {withPinCode ? (
        <TextField
          id="profile-pin-code"
          label="PIN code for shopping"
          labelSuffix="(optional)"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={6}
          className="sm:max-w-xs"
          hint="We show shops around this PIN code."
          error={errors.savedPinCode?.message}
          {...form.register("savedPinCode")}
        />
      ) : null}
      {formError ? <FormAlert>{formError}</FormAlert> : null}
      <SubmitButton
        pending={update.isPending}
        pendingLabel="Saving…"
        disabled={!isDirty}
        className="sm:w-auto sm:self-start"
      >
        <Save aria-hidden="true" />
        Save details
      </SubmitButton>
    </form>
  );
}
