import type { LucideIcon } from "lucide-react";
import { Inbox } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  /** Usually a primary action, e.g. "Add product". */
  action?: ReactNode;
  /** Smaller, tinted version for use inside a dashboard card. */
  compact?: boolean;
  className?: string;
}

/** A successful load that returned nothing (jai-mata-di `Empty`). */
export function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  action,
  compact = false,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-200 text-center",
        compact ? "bg-slate-50/60 px-4 py-6" : "bg-card px-6 py-12",
        className,
      )}
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-accent text-primary-dark shadow-sm">
        <Icon aria-hidden="true" className="size-6" />
      </span>
      <div className="flex max-w-md flex-col gap-1">
        <p className="font-semibold text-foreground">{title}</p>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}
