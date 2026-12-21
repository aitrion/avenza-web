import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Responsive list pattern (jai-mata-di admin `MobileList`): phones get one card
 * per row with every detail and action visible; from `md` up the page shows a
 * table inside `DesktopTable`. Never shrink a wide table onto a phone.
 *
 *   <MobileList label="Bills">{bills.map((b) => <MobileCard … />)}</MobileList>
 *   <DesktopTable><table>…</table></DesktopTable>
 */
export function MobileList({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul className="space-y-3 md:hidden" aria-label={label}>
      {children}
    </ul>
  );
}

interface MobileCardProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Usually a StatusBadge, top right. */
  badge?: ReactNode;
  /** `CardDetail` items, laid out two per row. */
  children?: ReactNode;
  /** Buttons at the bottom; use `cardActionClass` for 40 px touch targets. */
  actions?: ReactNode;
}

/** One row of a `MobileList` as a card. */
export function MobileCard({ title, subtitle, badge, children, actions }: MobileCardProps) {
  return (
    <li className="card-surface p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="leading-snug font-semibold break-words text-foreground">{title}</p>
          {subtitle ? <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p> : null}
        </div>
        {badge ? <div className="shrink-0">{badge}</div> : null}
      </div>
      {children ? (
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">{children}</dl>
      ) : null}
      {actions ? (
        <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">{actions}</div>
      ) : null}
    </li>
  );
}

/** A label and value inside a `MobileCard`. `wide` spans the whole row. */
export function CardDetail({
  label,
  children,
  wide = false,
}: {
  label: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={cn("min-w-0", wide && "col-span-2")}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-medium break-words text-foreground">{children}</dd>
    </div>
  );
}

/** The `md`+ half of the pattern: a card that scrolls a table horizontally if it must. */
export function DesktopTable({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "hidden overflow-x-auto card-surface md:block",
        "[&_table]:w-full [&_table]:text-sm [&_tbody_tr]:border-t [&_tbody_tr]:border-slate-100 [&_tbody_tr:hover]:bg-slate-50 [&_td]:px-4 [&_td]:py-3 [&_th]:bg-slate-50 [&_th]:px-4 [&_th]:py-3 [&_th]:text-left [&_th]:text-xs [&_th]:font-semibold [&_th]:tracking-wide [&_th]:text-muted-foreground [&_th]:uppercase",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** 40 px tall card action buttons (links or buttons). */
export const cardActionClass =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-card px-3.5 text-sm font-semibold text-primary-dark transition-colors hover:bg-surface-2";
