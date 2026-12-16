import { Lock } from "lucide-react";

import { cn } from "@/lib/utils";

interface PermissionDeniedStateProps {
  title?: string;
  description?: string;
  className?: string;
}

/**
 * Shown when the API answers 403. Hiding UI by permission is a convenience only:
 * the backend is authoritative, so this state must exist even for hidden screens.
 */
export function PermissionDeniedState({
  title = "You don't have access to this",
  description = "Ask your shop owner or administrator if you need access.",
  className,
}: PermissionDeniedStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center gap-3 rounded-lg border bg-card px-4 py-10 text-center",
        className,
      )}
    >
      <Lock aria-hidden="true" className="size-8 text-muted-foreground" />
      <div className="flex flex-col gap-1">
        <p className="font-semibold text-navy">{title}</p>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}
