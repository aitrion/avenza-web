"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LogIn, MailCheck } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { FormAlert } from "@/components/forms/form-alert";
import { PasswordField } from "@/components/forms/password-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { TextField } from "@/components/forms/text-field";
import { Button } from "@/components/ui/button";

import { getAuthError, type AuthErrorInfo } from "../errors";
import { applyServerFieldErrors } from "../form-errors";
import { useCompleteSignIn, useLoginMutation, useResendOtpMutation } from "../hooks";
import { loginFormSchema, toLoginBody, type LoginFormValues } from "../schemas";
import { authPageQuery } from "./auth-links";

interface LoginFormProps {
  /** Return path from `?from=`; honoured when this user may open it. */
  from?: string | null;
  /** Prefill from `?identifier=` (after a password reset). */
  defaultIdentifier?: string;
  /** Show the "password updated" notice (after a password reset). */
  passwordReset?: boolean;
}

/** One sign-in form for everyone: email or phone plus password (D3). */
export function LoginForm({ from, defaultIdentifier = "", passwordReset = false }: LoginFormProps) {
  const router = useRouter();
  const login = useLoginMutation();
  const resendOtp = useResendOtpMutation();
  const completeSignIn = useCompleteSignIn();
  const [formError, setFormError] = useState<AuthErrorInfo | null>(null);
  const [opening, setOpening] = useState(false);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { identifier: defaultIdentifier, password: "" },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const session = await login.mutateAsync(toLoginBody(values));
      setOpening(true);
      await completeSignIn(session, from);
    } catch (error) {
      setOpening(false);
      if (!applyServerFieldErrors(form.setError, error, ["identifier", "password"])) {
        setFormError(getAuthError(error, "login"));
      }
    }
  });

  const identifier = useWatch({ control: form.control, name: "identifier" }).trim();
  const typedEmail = identifier.includes("@") ? identifier : "";

  async function goToVerification() {
    const query = authPageQuery({ email: typedEmail || undefined, from });
    if (!typedEmail) {
      router.push(`/verify-email${query}` as Route);
      return;
    }
    try {
      await resendOtp.mutateAsync({ email: typedEmail, purpose: "verify_email" });
    } catch {
      // A cooldown or rate limit means a code is already on its way; the page can resend later.
    }
    router.push(`/verify-email${authPageQuery({ email: typedEmail, from, sent: true })}` as Route);
  }

  const pending = login.isPending || opening;

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5" aria-label="Sign in">
      {passwordReset ? (
        <FormAlert tone="success">Your password was updated. Sign in with the new one.</FormAlert>
      ) : null}

      <TextField
        id="login-identifier"
        label="Email or phone number"
        type="text"
        inputMode="email"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="you@example.com or 98765 43210"
        error={errors.identifier?.message}
        {...form.register("identifier")}
      />
      <PasswordField
        id="login-password"
        label="Password"
        autoComplete="current-password"
        placeholder="Your password"
        error={errors.password?.message}
        {...form.register("password")}
      />

      {formError ? (
        <FormAlert
          title={formError.code === "email_not_verified" ? "Verify your email first" : undefined}
          action={
            formError.code === "email_not_verified" ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void goToVerification()}
                disabled={resendOtp.isPending}
              >
                <MailCheck aria-hidden="true" />
                {typedEmail ? "Send me a code" : "Verify my email"}
              </Button>
            ) : null
          }
        >
          {formError.message}
          {formError.requestId && formError.code !== "invalid_credentials" ? (
            <span className="mt-1 block text-xs text-muted-foreground">
              Reference: <span className="font-mono">{formError.requestId}</span>
            </span>
          ) : null}
        </FormAlert>
      ) : null}

      <SubmitButton pending={pending} pendingLabel={opening ? "Opening…" : "Signing in…"}>
        <LogIn aria-hidden="true" />
        Sign in
      </SubmitButton>

      <div className="flex flex-col items-center justify-between gap-3 text-sm sm:flex-row">
        <Link
          href={`/forgot-password${authPageQuery({ email: typedEmail || undefined })}` as Route}
          className="font-semibold text-primary-dark underline-offset-4 hover:underline"
        >
          Forgot password?
        </Link>
        <p className="text-muted-foreground">
          New to AVENZA?{" "}
          <Link
            href={`/register${authPageQuery({ from })}` as Route}
            className="font-semibold text-primary-dark underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </form>
  );
}
