import { Sparkles, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { StatusBadge } from "@/components/data/status-badge";
import { cn } from "@/lib/utils";

interface ComingSoonProps {
  title: string;
  description: string;
  /** What arrives here and when, e.g. "Bills and invoices arrive in milestone 4." */
  plannedFor: string;
  icon?: LucideIcon;
  children?: ReactNode;
  className?: string;
}

/** A tidy placeholder card for a section that a later milestone builds. */
export function ComingSoon({
  title,
  description,
  plannedFor,
  icon: Icon = Sparkles,
  children,
  className,
}: ComingSoonProps) {
  return (
    <section
      className={cn("relative dash-rise overflow-hidden card-surface p-5 sm:p-6", className)}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 -right-10 size-32 rounded-full bg-sky-50"
      />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent text-primary-dark">
          <Icon aria-hidden="true" className="size-6" />
        </span>
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg">{title}</h2>
            <StatusBadge tone="pending">Coming soon</StatusBadge>
          </div>
          <p className="text-sm text-muted-foreground">{description}</p>
          <p className="text-sm text-foreground">{plannedFor}</p>
          {children}
        </div>
      </div>
    </section>
  );
}
