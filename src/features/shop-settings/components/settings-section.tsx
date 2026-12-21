"use client";

import { Lock, RotateCcw, Save, type LucideIcon } from "lucide-react";
import type { FormEventHandler, ReactNode } from "react";

import { CardTitle, DashCard } from "@/components/dashboard";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";

interface SettingsSectionProps {
  id: string;
  icon: LucideIcon;
  title: string;
  hint: string;
  /** From the membership's permissions (usability only; the API decides). */
  canEdit: boolean;
  /** Shown instead of the save button when the user can't edit. */
  readOnlyNote?: string;
  onSubmit: FormEventHandler<HTMLFormElement>;
  pending: boolean;
  dirty: boolean;
  onReset: () => void;
  error: string | null;
  saveLabel: string;
  children: ReactNode;
  /** Optional live preview beside the form (stacks under it on phones). */
  preview?: ReactNode;
}

/**
 * One settings card (jai-mata-di SettingsForms look): title and hint, fields,
 * "Save" with "Undo changes". Without permission the fields are disabled through
 * the fieldset and a note explains why.
 */
export function SettingsSection({
  id,
  icon: Icon,
  title,
  hint,
  canEdit,
  readOnlyNote = "Only the shop owner can change these settings.",
  onSubmit,
  pending,
  dirty,
  onReset,
  error,
  saveLabel,
  children,
  preview,
}: SettingsSectionProps) {
  const titleId = `${id}-title`;
  const form = (
    <DashCard aria-labelledby={titleId}>
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-primary-dark">
          <Icon aria-hidden="true" className="size-5" />
        </span>
        <CardTitle id={titleId} title={title} hint={hint} />
      </div>
      <form noValidate onSubmit={onSubmit} className="mt-5" aria-labelledby={titleId}>
        <fieldset disabled={!canEdit || pending} className="flex min-w-0 flex-col gap-5">
          {children}
        </fieldset>
        {error ? <FormAlert className="mt-5">{error}</FormAlert> : null}
        {canEdit ? (
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <SubmitButton
              pending={pending}
              pendingLabel="Saving…"
              disabled={!dirty}
              className="sm:w-auto"
            >
              <Save aria-hidden="true" />
              {saveLabel}
            </SubmitButton>
            {dirty && !pending ? (
              <Button type="button" variant="ghost" onClick={onReset}>
                <RotateCcw aria-hidden="true" />
                Undo changes
              </Button>
            ) : null}
          </div>
        ) : (
          <p className="mt-6 flex items-center gap-2 rounded-xl bg-surface-2 px-3 py-2.5 text-sm text-muted-foreground">
            <Lock aria-hidden="true" className="size-4 shrink-0" />
            {readOnlyNote}
          </p>
        )}
      </form>
    </DashCard>
  );

  if (!preview) return form;
  return (
    <div className="grid items-start gap-4 sm:gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      {form}
      <div className="xl:sticky xl:top-24">{preview}</div>
    </div>
  );
}
