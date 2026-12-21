import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  description?: string;
  /** Icon tile on the left (the CustomerDashboard section header look). */
  icon?: LucideIcon;
  /** Page-level actions, right-aligned on wide screens. */
  actions?: ReactNode;
  className?: string;
}

/** Page title block for dashboard pages: optional icon tile, title, description, actions. */
export function PageHeader({
  title,
  description,
  icon: Icon,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn("flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between", className)}
    >
      <div className="flex items-start gap-3">
        {Icon ? (
          <span className="hidden size-12 shrink-0 items-center justify-center rounded-2xl bg-card text-primary-dark shadow-sm ring-1 ring-slate-200/80 sm:flex">
            <Icon aria-hidden="true" className="size-6" />
          </span>
        ) : null}
        <div className="min-w-0">
          <h1 className="text-[clamp(1.375rem,1vw+1.1rem,1.75rem)] leading-tight">{title}</h1>
          {description ? (
            <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
          ) : null}
        </div>
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
