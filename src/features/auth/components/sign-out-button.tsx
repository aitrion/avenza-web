"use client";

import { LogOut } from "lucide-react";
import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";

import { useSignOut } from "../hooks";

type SignOutButtonProps = Omit<ComponentProps<typeof Button>, "onClick" | "children"> & {
  /** Revoke every session of this user, not just this device. */
  everywhere?: boolean;
  /** Icon only below `sm` (keeps an accessible name). */
  compact?: boolean;
  label?: string;
};

export function SignOutButton({
  everywhere = false,
  compact = false,
  label,
  variant = "outline",
  ...props
}: SignOutButtonProps) {
  const signOut = useSignOut();
  const text = label ?? (everywhere ? "Sign out of all devices" : "Sign out");
  return (
    <Button
      type="button"
      variant={variant}
      disabled={signOut.isPending}
      aria-busy={signOut.isPending || undefined}
      onClick={() => signOut.mutate({ everywhere })}
      {...props}
    >
      <LogOut aria-hidden="true" />
      <span className={compact ? "sr-only sm:not-sr-only" : undefined}>
        {signOut.isPending ? "Signing out…" : text}
      </span>
    </Button>
  );
}
