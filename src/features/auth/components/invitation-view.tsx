"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { MailX, Store } from "lucide-react";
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
  acceptInvitationFormSchema,
  PASSWORD_MIN,
  type AcceptInvitationFormValues,
  type InvitationPreview,
} from "../schemas";

const ROLE_LABEL = { owner: "Owner", employee: "Employee" } as const;

/**
 * /invite/[token] (D6): preview the invitation, then either set up a new account
 * (name, optional phone, password) or, when the email already has an account,
 * accept with one tap. Either way the response signs the user in.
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

  async function submit(body: { token: string; name?: string; phone?: string; password?: string }) {
    setFormError(null);
    try {
      const session = await accept.mutateAsync(body);
      setOpening(true);
      await completeSignIn(session, null);
    } catch (error) {
      setOpening(false);
      if (!applyServerFieldErrors(form.setError, error, ["name", "phone", "password"])) {
        setFormError(getAuthError(error, "accept-invitation").message);
      }
    }
  }

  const onCreateAccount = form.handleSubmit(({ name, phone, password }) =>
    submit({ token, name, password, ...(phone ? { phone } : {}) }),
  );

  const signedInAsSomeoneElse =
    me.data && me.data.email.toLowerCase() !== invitation.email.toLowerCase();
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
        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            {invitation.email} already has an AVENZA account. Accept to add {invitation.shopName} to
            it.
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
