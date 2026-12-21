import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SubmitButtonProps extends Omit<ComponentProps<typeof Button>, "type"> {
  pending: boolean;
  /** Label while pending, e.g. "Signing in…". */
  pendingLabel: string;
}

/** Full-width form submit with a spinner. Disabled while pending so a double tap can't submit twice. */
export function SubmitButton({
  pending,
  pendingLabel,
  children,
  className,
  disabled,
  ...props
}: SubmitButtonProps) {
  return (
    <Button
      type="submit"
      size="lg"
      disabled={pending || disabled}
      aria-busy={pending || undefined}
      className={cn("w-full", className)}
      {...props}
    >
      {pending ? (
        <>
          <span
            aria-hidden="true"
            className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
          />
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
