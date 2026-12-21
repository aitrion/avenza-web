"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { TextField } from "@/components/forms/text-field";

import { getAuthError } from "../errors";
import { applyServerFieldErrors } from "../form-errors";
import { useCompleteSignIn, useVerifyEmailMutation } from "../hooks";
import { verifyEmailFormSchema, type VerifyEmailFormValues } from "../schemas";
import { useCooldown } from "../use-cooldown";
import { authPageQuery } from "./auth-links";
import { AuthStepIcon } from "./auth-card";
import { OTP_RESEND_COOLDOWN_SECONDS, OtpResend } from "./otp-resend";

interface VerifyEmailFormProps {
  defaultEmail?: string;
  /** A code was just sent (after register): start the resend cooldown. */
  codeSent?: boolean;
  from?: string | null;
}

/** Step 2 of registration (D4): the 6-digit email code verifies the account and signs in. */
export function VerifyEmailForm({
  defaultEmail = "",
  codeSent = false,
  from,
}: VerifyEmailFormProps) {
  const verify = useVerifyEmailMutation();
  const completeSignIn = useCompleteSignIn();
  const cooldown = useCooldown(codeSent ? OTP_RESEND_COOLDOWN_SECONDS : 0);
  const [formError, setFormError] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const [sentOnce, setSentOnce] = useState(codeSent);

  const form = useForm<VerifyEmailFormValues>({
    resolver: zodResolver(verifyEmailFormSchema),
    defaultValues: { email: defaultEmail, code: "" },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const session = await verify.mutateAsync(values);
      setOpening(true);
      await completeSignIn(session, from);
    } catch (error) {
      setOpening(false);
      const info = getAuthError(error, "verify");
      if (info.code === "otp_invalid") {
        form.setError("code", { type: "server", message: info.message }, { shouldFocus: true });
      } else if (!applyServerFieldErrors(form.setError, error, ["email", "code"])) {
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
      aria-label="Verify your email"
    >
      <div className="text-center">
        <AuthStepIcon>
          <MailCheck aria-hidden="true" className="size-6" />
        </AuthStepIcon>
        <p className="text-sm text-muted-foreground">
          {codeSent && defaultEmail ? (
            <>
              We sent a 6-digit code to <strong className="text-foreground">{defaultEmail}</strong>.
              It expires in 10 minutes.
            </>
          ) : (
            "Enter your email, ask for a code, then type the 6 digits we send you."
          )}
        </p>
      </div>

      <TextField
        id="verify-email"
        label="Email"
        type="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        error={errors.email?.message}
        {...form.register("email")}
      />
      <TextField
        id="verify-code"
        label="6-digit code"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        placeholder="000000"
        inputClassName="text-center font-mono text-2xl tracking-[0.5em]"
        error={errors.code?.message}
        {...form.register("code")}
      />

      {formError ? <FormAlert>{formError}</FormAlert> : null}

      <SubmitButton
        pending={verify.isPending || opening}
        pendingLabel={opening ? "Opening…" : "Verifying…"}
      >
        Verify email
      </SubmitButton>

      <OtpResend
        purpose="verify_email"
        getEmail={getEmail}
        remaining={cooldown.remaining}
        startCooldown={(seconds) => {
          setSentOnce(true);
          cooldown.start(seconds);
        }}
        onError={setFormError}
        label={sentOnce ? "Resend code" : "Send code"}
      />

      <p className="text-center text-sm">
        <Link
          href={`/login${authPageQuery({ from })}` as Route}
          className="font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
