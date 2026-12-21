"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus } from "lucide-react";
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

import { getAuthError, type AuthErrorInfo } from "../errors";
import { applyServerFieldErrors } from "../form-errors";
import { useRegisterMutation } from "../hooks";
import { PASSWORD_MIN, registerFormSchema, type RegisterFormValues } from "../schemas";
import { authPageQuery } from "./auth-links";

/** Customer registration (D4): name, email, phone, password, then a 6-digit email code. */
export function RegisterForm({ from }: { from?: string | null }) {
  const router = useRouter();
  const { notify } = useToast();
  const registerMutation = useRegisterMutation();
  const [formError, setFormError] = useState<AuthErrorInfo | null>(null);

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { name: "", email: "", phone: "", password: "", confirmPassword: "" },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(async ({ name, email, phone, password }) => {
    setFormError(null);
    try {
      await registerMutation.mutateAsync({ name, email, phone, password });
      notify(`We've emailed a 6-digit code to ${email}.`);
      router.push(`/verify-email${authPageQuery({ email, from, sent: true })}` as Route);
    } catch (error) {
      if (!applyServerFieldErrors(form.setError, error, ["name", "email", "phone", "password"])) {
        setFormError(getAuthError(error, "register"));
      }
    }
  });

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className="flex flex-col gap-5"
      aria-label="Create an account"
    >
      <TextField
        id="register-name"
        label="Full name"
        autoComplete="name"
        placeholder="Your name"
        error={errors.name?.message}
        {...form.register("name")}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          id="register-email"
          label="Email"
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="you@example.com"
          error={errors.email?.message}
          {...form.register("email")}
        />
        <TextField
          id="register-phone"
          label="Mobile number"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="98765 43210"
          hint="Bills shops make with this number appear in your account."
          error={errors.phone?.message}
          {...form.register("phone")}
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <PasswordField
          id="register-password"
          label="Password"
          autoComplete="new-password"
          hint={`At least ${PASSWORD_MIN} characters.`}
          error={errors.password?.message}
          {...form.register("password")}
        />
        <PasswordField
          id="register-confirm-password"
          label="Confirm password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...form.register("confirmPassword")}
        />
      </div>

      {formError ? <FormAlert>{formError.message}</FormAlert> : null}

      <SubmitButton pending={registerMutation.isPending} pendingLabel="Creating your account…">
        <UserPlus aria-hidden="true" />
        Create account
      </SubmitButton>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href={`/login${authPageQuery({ from })}` as Route}
          className="font-semibold text-primary-dark underline-offset-4 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
