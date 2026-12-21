import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface DashboardHeroProps {
  /** Small line above the title, e.g. "Good morning, Asha". */
  eyebrow?: ReactNode;
  title: string;
  /** Line under the title, e.g. the date or the shop name. */
  subtitle?: ReactNode;
  /** Buttons (use Button variant="white" and variant="glass"). */
  actions?: ReactNode;
  /** Optional glass panel on the right, e.g. today's sales. */
  aside?: ReactNode;
  className?: string;
}

/**
 * The gradient hero at the top of every dashboard (jai-mata-di AdminDashboard and
 * CustomerDashboard Welcome). Text is white on primary/primary-dark, which passes
 * 4.5:1; the cyan only appears in decorative glows.
 */
export function DashboardHero({
  eyebrow,
  title,
  subtitle,
  actions,
  aside,
  className,
}: DashboardHeroProps) {
  return (
    <section
      className={cn(
        "relative dash-rise overflow-hidden rounded-3xl bg-linear-to-br from-primary-dark via-primary to-primary p-5 text-white shadow-hero sm:p-7 lg:p-8",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-16 size-64 rounded-full bg-white/10 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/3 size-56 rounded-full bg-brand-secondary/30 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.9)_1px,transparent_1px)] [mask-image:linear-gradient(to_left,black,transparent_70%)] [background-size:18px_18px] opacity-[0.12]"
      />
      <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          {eyebrow ? <p className="text-sm font-medium text-white">{eyebrow}</p> : null}
          <h1 className="mt-1 text-[clamp(1.6rem,2.5vw+1rem,2.5rem)] leading-tight text-white">
            {title}
          </h1>
          {subtitle ? (
            <div className="mt-1.5 text-sm text-white sm:text-base">{subtitle}</div>
          ) : null}
          {actions ? <div className="mt-5 flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
        {aside ? (
          <div className="w-full rounded-2xl bg-white/15 p-4 ring-1 ring-white/25 backdrop-blur-sm sm:p-5 md:w-72 md:shrink-0 lg:w-80">
            {aside}
          </div>
        ) : null}
      </div>
    </section>
  );
}
