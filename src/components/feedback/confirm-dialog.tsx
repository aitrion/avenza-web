"use client";

import type { ReactNode } from "react";

import { FormAlert } from "@/components/forms/form-alert";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  /** Label while the action runs, e.g. "Suspending…". */
  pendingLabel?: string;
  /** Destructive actions (suspend, disable) get a red confirm button. */
  destructive?: boolean;
  pending?: boolean;
  /** Error from the last attempt; the dialog stays open so the user can retry. */
  error?: string | null;
  /**
   * Runs on confirm. The dialog does not close itself: close it from the
   * caller once the action succeeds.
   */
  onConfirm: () => void;
  /** Extra content between the description and the buttons (e.g. a reason field). */
  children?: ReactNode;
  /** Set when `children` holds a form: the confirm button submits it instead of calling onConfirm. */
  formId?: string;
}

/**
 * Confirmation for consequential actions (suspend, activate, disable, resend).
 * Built on the Radix alert dialog: focus is trapped, Escape cancels, and focus
 * returns to the button that opened it.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  pendingLabel,
  destructive = false,
  pending = false,
  error,
  onConfirm,
  children,
  formId,
}: ConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => (pending ? undefined : onOpenChange(next))}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription asChild={typeof description !== "string"}>
            {typeof description === "string" ? description : <div>{description}</div>}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {children}
        {error ? <FormAlert>{error}</FormAlert> : null}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <Button
            type={formId ? "submit" : "button"}
            form={formId}
            variant={destructive ? "destructive" : "default"}
            disabled={pending}
            aria-busy={pending || undefined}
            onClick={formId ? undefined : onConfirm}
          >
            {pending ? (pendingLabel ?? confirmLabel) : confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
