"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { useToast } from "@/components/feedback/toast";
import { FormAlert } from "@/components/forms/form-alert";
import { PasswordField } from "@/components/forms/password-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { TextField } from "@/components/forms/text-field";

import { getAuthError } from "../errors";
import { applyServerFieldErrors } from "../form-errors";
import { useResetPasswordMutation } from "../hooks";
import { PASSWORD_MIN, resetPasswordFormSchema, type ResetPasswordFormValues } from "../schemas";
import { useCooldown } from "../use-cooldown";
import { authPageQuery } from "./auth-links";
import { OTP_RESEND_COOLDOWN_SECONDS, OtpResend } from "./otp-resend";

interface ResetPasswordFormProps {
  defaultEmail?: string;
  /** A code was just sent (from the forgot-password step): start the resend cooldown. */
  codeSent?: boolean;
}

/** Step 2 of a password reset: email + code + new password. Success signs out every device. */
export function ResetPasswordForm({ defaultEmail = "", codeSent = false }: ResetPasswordFormProps) {
  const router = useRouter();
  const { notify } = useToast();
  const reset = useResetPasswordMutation();
  const cooldown = useCooldown(codeSent ? OTP_RESEND_COOLDOWN_SECONDS : 0);
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: { email: defaultEmail, code: "", newPassword: "", confirmPassword: "" },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(async ({ email, code, newPassword }) => {
    setFormError(null);
    try {
      await reset.mutateAsync({ email, code, newPassword });
      notify("Password updated. Sign in with your new password.");
      router.replace(`/login${authPageQuery({ identifier: email, reset: true })}` as Route);
    } catch (error) {
      const info = getAuthError(error, "reset");
      if (info.code === "otp_invalid") {
        form.setError("code", { type: "server", message: info.message }, { shouldFocus: true });
      } else if (!applyServerFieldErrors(form.setError, error, ["email", "code", "newPassword"])) {
        setFormError(info.message);
      }
    }
  });

  async function getEmail(): Promise<string | null> {
    setFormError(null);
    const valid = await form.trigger("email", { shouldFocus: true });
    return valid ? form.getValues("email").trim() : null;
  }

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className="flex flex-col gap-5"
      aria-label="Choose a new password"
    >
      <TextField
        id="reset-email"
        label="Email"
        type="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        error={errors.email?.message}
        {...form.register("email")}
      />
      <TextField
        id="reset-code"
        label="6-digit code"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        placeholder="000000"
        inputClassName="text-center font-mono text-2xl tracking-[0.5em]"
        error={errors.code?.message}
        {...form.register("code")}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <PasswordField
          id="reset-new-password"
          label="New password"
          autoComplete="new-password"
          hint={`At least ${PASSWORD_MIN} characters.`}
          error={errors.newPassword?.message}
          {...form.register("newPassword")}
        />
        <PasswordField
          id="reset-confirm-password"
          label="Confirm new password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...form.register("confirmPassword")}
        />
      </div>

      {formError ? <FormAlert>{formError}</FormAlert> : null}

      <SubmitButton pending={reset.isPending} pendingLabel="Updating password…">
        Update password
      </SubmitButton>

      <OtpResend
        purpose="reset_password"
        getEmail={getEmail}
        remaining={cooldown.remaining}
        startCooldown={cooldown.start}
        onError={setFormError}
      />

      <p className="text-center text-sm">
        <Link
          href="/login"
          className="font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
