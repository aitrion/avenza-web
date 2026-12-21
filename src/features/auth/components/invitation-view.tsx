"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { MailX, Store } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { StatusBadge } from "@/components/data/status-badge";
import { FormAlert } from "@/components/forms/form-alert";
import { PasswordField } from "@/components/forms/password-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { TextField } from "@/components/forms/text-field";
import { EmptyState, PageSpinner } from "@/components/states";
import { Button } from "@/components/ui/button";

import { getAuthError } from "../errors";
import { applyServerFieldErrors } from "../form-errors";
import { useAcceptInvitationMutation, useCompleteSignIn, useMe } from "../hooks";
import { authQueries } from "../queries";
import {
  acceptExistingInvitationFormSchema,
  acceptInvitationFormSchema,
  PASSWORD_MIN,
  type AcceptExistingInvitationFormValues,
  type AcceptInvitationFormValues,
  type InvitationPreview,
} from "../schemas";
import { authPageQuery } from "./auth-links";

const ROLE_LABEL = { owner: "Owner", employee: "Employee" } as const;

/**
 * /invite/[token] (D6): preview the invitation, then either set up a new account
 * (name, optional phone, password) or, when the email already has an account,
 * confirm it with that account's password (one tap when already signed in as
 * it). Either way the response signs the user in.
 */
export function InvitationView({ token }: { token: string }) {
  const invitation = useQuery(authQueries.invitation(token));

  if (invitation.isPending) return <PageSpinner label="Opening your invitation…" />;

  if (invitation.isError) {
    const info = getAuthError(invitation.error, "invitation");
    const expired = info.code === "invitation_expired";
    return (
      <EmptyState
        icon={MailX}
        title={expired ? "This invitation has expired" : "We couldn't open this invitation"}
        description={info.message}
        action={
          expired || info.code === "not_found" ? (
            <Button asChild variant="outline">
              <Link href="/login">Go to sign in</Link>
            </Button>
          ) : (
            <Button variant="outline" onClick={() => void invitation.refetch()}>
              Try again
            </Button>
          )
        }
      />
    );
  }

  return <InvitationAccept token={token} invitation={invitation.data} />;
}

function InvitationAccept({ token, invitation }: { token: string; invitation: InvitationPreview }) {
  const me = useMe();
  const accept = useAcceptInvitationMutation();
  const completeSignIn = useCompleteSignIn();
  const [formError, setFormError] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);

  const form = useForm<AcceptInvitationFormValues>({
    resolver: zodResolver(acceptInvitationFormSchema),
    defaultValues: { name: "", phone: "", password: "", confirmPassword: "" },
  });
  const { errors } = form.formState;

  /** Resolves with the error (already shown) when accepting fails, or null. */
  async function submit(body: {
    token: string;
    name?: string;
    phone?: string;
    password?: string;
  }): Promise<unknown> {
    setFormError(null);
    try {
      const session = await accept.mutateAsync(body);
      setOpening(true);
      await completeSignIn(session, null);
      return null;
    } catch (error) {
      setOpening(false);
      // The existing-account form shows its own errors.
      if (invitation.userExists && body.password !== undefined) return error;
      if (!applyServerFieldErrors(form.setError, error, ["name", "phone", "password"])) {
        setFormError(getAuthError(error, "accept-invitation").message);
      }
      return error;
    }
  }

  const onCreateAccount = form.handleSubmit(({ name, phone, password }) =>
    submit({ token, name, password, ...(phone ? { phone } : {}) }),
  );

  const signedInAsInvitee =
    me.data !== undefined && me.data.email.toLowerCase() === invitation.email.toLowerCase();
  const signedInAsSomeoneElse = me.data !== undefined && !signedInAsInvitee;
  const pending = accept.isPending || opening;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start gap-4 rounded-2xl bg-accent p-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary to-primary-dark text-white">
          <Store aria-hidden="true" className="size-6" />
        </span>
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">You&apos;re invited to join</p>
          <p className="truncate text-lg font-bold text-foreground">{invitation.shopName}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
            <StatusBadge tone="info" icon={null}>
              {ROLE_LABEL[invitation.role]}
            </StatusBadge>
            <span className="truncate text-muted-foreground">{invitation.email}</span>
          </div>
        </div>
      </div>

      {signedInAsSomeoneElse ? (
        <FormAlert tone="info">
          You&apos;re signed in as {me.data?.email}. Accepting signs you in as {invitation.email}.
        </FormAlert>
      ) : null}

      {invitation.userExists ? (
        signedInAsInvitee ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-muted-foreground">
              You&apos;re signed in as {invitation.email}. Accept to add {invitation.shopName} to
              your account.
            </p>
            {formError ? <FormAlert>{formError}</FormAlert> : null}
            <Button
              type="button"
              size="lg"
              className="w-full"
              disabled={pending}
              aria-busy={pending || undefined}
              onClick={() => void submit({ token })}
            >
              {pending ? "Accepting…" : "Accept invitation"}
            </Button>
          </div>
        ) : (
          <ExistingAccountAccept
            invitation={invitation}
            pending={pending}
            opening={opening}
            onAccept={(password) => submit({ token, password })}
          />
        )
      ) : (
        <form
          noValidate
          onSubmit={onCreateAccount}
          className="flex flex-col gap-5"
          aria-label="Set up your account"
        >
          <p className="text-sm text-muted-foreground">
            Set up your account to start. You&apos;ll sign in with {invitation.email} or the phone
            number you add here.
          </p>
          <TextField
            id="invite-name"
            label="Full name"
            autoComplete="name"
            error={errors.name?.message}
            {...form.register("name")}
          />
          <TextField
            id="invite-phone"
            label="Mobile number"
            labelSuffix="(optional)"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            hint="Lets you sign in with your phone number too."
            error={errors.phone?.message}
            {...form.register("phone")}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <PasswordField
              id="invite-password"
              label="Password"
              autoComplete="new-password"
              hint={`At least ${PASSWORD_MIN} characters.`}
              error={errors.password?.message}
              {...form.register("password")}
            />
            <PasswordField
              id="invite-confirm-password"
              label="Confirm password"
              autoComplete="new-password"
              error={errors.confirmPassword?.message}
              {...form.register("confirmPassword")}
            />
          </div>
          {formError ? <FormAlert>{formError}</FormAlert> : null}
          <SubmitButton pending={pending} pendingLabel={opening ? "Opening…" : "Setting up…"}>
            Accept and set password
          </SubmitButton>
        </form>
      )}
    </div>
  );
}

/**
 * The email already has an AVENZA account: confirm it is theirs with its password
 * (M1 contract amendment), so an invitation link alone can't add a shop to
 * someone else's account.
 */
function ExistingAccountAccept({
  invitation,
  pending,
  opening,
  onAccept,
}: {
  invitation: InvitationPreview;
  pending: boolean;
  opening: boolean;
  onAccept: (password: string) => Promise<unknown>;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<AcceptExistingInvitationFormValues>({
    resolver: zodResolver(acceptExistingInvitationFormSchema),
    defaultValues: { password: "" },
  });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(async ({ password }) => {
    setFormError(null);
    const error = await onAccept(password);
    if (!error) return;
    const info = getAuthError(error, "accept-invitation");
    if (info.code === "invalid_credentials") {
      form.setError("password", { type: "server", message: info.message }, { shouldFocus: true });
    } else if (!applyServerFieldErrors(form.setError, error, ["password"])) {
      setFormError(info.message);
    }
  });

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className="flex flex-col gap-5"
      aria-label="Confirm your account"
    >
      <p className="text-sm text-muted-foreground">
        {invitation.email} already has an AVENZA account. Enter its password to add{" "}
        {invitation.shopName} to it.
      </p>
      <input type="hidden" name="username" autoComplete="username" value={invitation.email} />
      <div className="flex flex-col gap-2">
        <PasswordField
          id="invite-existing-password"
          label="Password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...form.register("password")}
        />
        <Link
          href={`/forgot-password${authPageQuery({ email: invitation.email })}` as Route}
          className="self-end rounded-md text-sm font-semibold text-primary-dark hover:underline"
        >
          Forgot password?
        </Link>
      </div>
      {formError ? <FormAlert>{formError}</FormAlert> : null}
      <SubmitButton pending={pending} pendingLabel={opening ? "Opening…" : "Accepting…"}>
        Accept invitation
      </SubmitButton>
    </form>
  );
}
