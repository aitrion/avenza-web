"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { useToast } from "@/components/feedback/toast";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { TextField } from "@/components/forms/text-field";

import { getAuthError } from "../errors";
import { applyServerFieldErrors } from "../form-errors";
import { useForgotPasswordMutation } from "../hooks";
import { forgotPasswordFormSchema, type ForgotPasswordFormValues } from "../schemas";
import { authPageQuery } from "./auth-links";
import { AuthStepIcon } from "./auth-card";

/** Step 1 of a password reset: email a code. The API answers 202 whether or not the email exists. */
export function ForgotPasswordForm({ defaultEmail = "" }: { defaultEmail?: string }) {
  const router = useRouter();
  const { notify } = useToast();
  const forgot = useForgotPasswordMutation();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordFormSchema),
    defaultValues: { email: defaultEmail },
  });

  const onSubmit = form.handleSubmit(async ({ email }) => {
    setFormError(null);
    try {
      await forgot.mutateAsync({ email });
      notify(`If an account uses ${email}, a reset code is on its way.`);
      router.push(`/reset-password${authPageQuery({ email, sent: true })}` as Route);
    } catch (error) {
      if (!applyServerFieldErrors(form.setError, error, ["email"])) {
        setFormError(getAuthError(error, "forgot").message);
      }
    }
  });

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className="flex flex-col gap-5"
      aria-label="Reset your password"
    >
      <div className="text-center">
        <AuthStepIcon>
          <KeyRound aria-hidden="true" className="size-6" />
        </AuthStepIcon>
        <p className="text-sm text-muted-foreground">
          Enter the email on your account. We&apos;ll send a 6-digit code to reset your password.
        </p>
      </div>
      <TextField
        id="forgot-email"
        label="Email"
        type="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        error={form.formState.errors.email?.message}
        {...form.register("email")}
      />
      {formError ? <FormAlert>{formError}</FormAlert> : null}
      <SubmitButton pending={forgot.isPending} pendingLabel="Sending code…">
        Send reset code
      </SubmitButton>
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
