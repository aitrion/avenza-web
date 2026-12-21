import { ChevronRight } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { riseDelay } from "./tones";

interface DashCardProps {
  children: ReactNode;
  className?: string;
  /** No inner padding, for lists that run edge to edge. */
  flush?: boolean;
  /** Entrance stagger in ms. */
  delay?: number;
  id?: string;
  "aria-labelledby"?: string;
}

/** The white rounded-2xl dashboard card (jai-mata-di `Card`). Renders a `<section>`. */
export function DashCard({
  children,
  className,
  flush = false,
  delay = 0,
  ...rest
}: DashCardProps) {
  return (
    <section
      style={riseDelay(delay)}
      className={cn(
        "dash-rise card-surface",
        flush ? "overflow-hidden pb-2" : "p-4 sm:p-6",
        className,
      )}
      {...rest}
    >
      {children}
    </section>
  );
}

interface CardTitleProps {
  title: string;
  hint?: string;
  /** Optional "View all" style link on the right. */
  link?: { href: Route; label: string };
  /** Heading id, so the card can be labelled by it. */
  id?: string;
  /** Heading level; h2 by default. */
  level?: "h2" | "h3";
  /** Extra content on the right, e.g. a button. */
  action?: ReactNode;
}

/** Card heading with an optional hint and link (jai-mata-di `CardTitle`). */
export function CardTitle({ title, hint, link, id, level = "h2", action }: CardTitleProps) {
  const Heading = level;
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <Heading id={id} className="text-base leading-snug font-semibold text-foreground">
          {title}
        </Heading>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      </div>
      {link ? (
        <Link
          href={link.href}
          className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-primary-dark transition hover:bg-accent"
        >
          {link.label}
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      ) : null}
      {action}
    </div>
  );
}
