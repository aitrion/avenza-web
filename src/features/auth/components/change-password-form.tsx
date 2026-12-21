"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { useToast } from "@/components/feedback/toast";
import { FormAlert } from "@/components/forms/form-alert";
import { PasswordField } from "@/components/forms/password-field";
import { SubmitButton } from "@/components/forms/submit-button";

import { getAuthError } from "../errors";
import { applyServerFieldErrors } from "../form-errors";
import { useChangePasswordMutation } from "../hooks";
import { changePasswordFormSchema, PASSWORD_MIN, type ChangePasswordFormValues } from "../schemas";

const EMPTY: ChangePasswordFormValues = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

/** POST /auth/change-password. Success keeps this device signed in and signs out the others. */
export function ChangePasswordForm() {
  const { notify } = useToast();
  const change = useChangePasswordMutation();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: EMPTY,
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(async ({ currentPassword, newPassword }) => {
    setFormError(null);
    try {
      await change.mutateAsync({ currentPassword, newPassword });
      form.reset(EMPTY);
      notify("Password changed. Other devices have been signed out.");
    } catch (error) {
      const info = getAuthError(error, "change-password");
      if (info.code === "invalid_credentials") {
        form.setError(
          "currentPassword",
          { type: "server", message: info.message },
          { shouldFocus: true },
        );
      } else if (
        !applyServerFieldErrors(form.setError, error, ["currentPassword", "newPassword"])
      ) {
        setFormError(info.message);
      }
    }
  });

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className="flex flex-col gap-5"
      aria-label="Change password"
    >
      <PasswordField
        id="change-current-password"
        label="Current password"
        autoComplete="current-password"
        error={errors.currentPassword?.message}
        {...form.register("currentPassword")}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <PasswordField
          id="change-new-password"
          label="New password"
          autoComplete="new-password"
          hint={`At least ${PASSWORD_MIN} characters.`}
          error={errors.newPassword?.message}
          {...form.register("newPassword")}
        />
        <PasswordField
          id="change-confirm-password"
          label="Confirm new password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...form.register("confirmPassword")}
        />
      </div>
      {formError ? <FormAlert>{formError}</FormAlert> : null}
      <SubmitButton
        pending={change.isPending}
        pendingLabel="Changing password…"
        className="sm:w-auto sm:self-start"
      >
        <KeyRound aria-hidden="true" />
        Change password
      </SubmitButton>
    </form>
  );
}
