import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** A definition list for detail pages: label above value, one or two columns. */
export function DetailList({
  children,
  columns = 2,
  className,
}: {
  children: ReactNode;
  columns?: 1 | 2 | 3;
  className?: string;
}) {
  return (
    <dl
      className={cn(
        "grid gap-x-6 gap-y-4 text-sm",
        columns === 2 && "sm:grid-cols-2",
        columns === 3 && "sm:grid-cols-2 lg:grid-cols-3",
        className,
      )}
    >
      {children}
    </dl>
  );
}

/** One label/value pair. Empty values read "Not set" so a blank never looks like a bug. */
export function DetailItem({
  label,
  children,
  wide = false,
  mono = false,
}: {
  label: string;
  children?: ReactNode;
  /** Spans every column. */
  wide?: boolean;
  /** Monospace, for codes such as GSTINs. */
  mono?: boolean;
}) {
  const empty = children === null || children === undefined || children === "";
  return (
    <div className={cn("min-w-0", wide && "sm:col-span-full")}>
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "mt-0.5 font-medium break-words",
          empty ? "text-muted-foreground" : "text-foreground",
          mono && !empty && "font-mono",
        )}
      >
        {empty ? "Not set" : children}
      </dd>
    </div>
  );
}
