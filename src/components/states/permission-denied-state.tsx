import { Lock } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface PermissionDeniedStateProps {
  title?: string;
  description?: string;
  /** Usually a link back to somewhere the user can go. */
  action?: ReactNode;
  className?: string;
}

/**
 * Shown when the API answers 403 or a guard hides an area. Hiding UI by
 * permission is a convenience only: the backend is authoritative, so this state
 * must exist even for hidden screens.
 */
export function PermissionDeniedState({
  title = "You don't have access to this",
  description = "Ask your shop owner or administrator if you need access.",
  action,
  className,
}: PermissionDeniedStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center gap-4 rounded-2xl border border-slate-200 bg-card px-6 py-12 text-center",
        className,
      )}
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-amber-50 text-warning-strong">
        <Lock aria-hidden="true" className="size-6" />
      </span>
      <div className="flex max-w-md flex-col gap-1">
        <p className="font-semibold text-foreground">{title}</p>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}
