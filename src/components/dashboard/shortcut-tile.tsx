import type { LucideIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { cn } from "@/lib/utils";

import { TONE_CLASSES, type Tone } from "./tones";

interface ShortcutTileProps {
  title: string;
  /** Second line, e.g. "12 bills" or "3 need stock". */
  meta: string;
  icon: LucideIcon;
  /** Omit for a section that is not built yet: the tile renders disabled with "Soon". */
  href?: Route;
  tone?: Tone;
  /** The one gradient tile per grid, for the main action. */
  primary?: boolean;
  /** Highlights the meta line (e.g. "3 pending"); always worded, never colour alone. */
  warn?: boolean;
}

const BASE =
  "group relative flex min-h-24 flex-col gap-2.5 overflow-hidden rounded-xl p-3 text-left transition sm:p-3.5";

/** Quick-action tile (jai-mata-di `Shortcut`). */
export function ShortcutTile({
  title,
  meta,
  icon: Icon,
  href,
  tone = "sky",
  primary = false,
  warn = false,
}: ShortcutTileProps) {
  const body = (
    <>
      <span
        className={cn(
          "flex size-9 items-center justify-center rounded-xl transition group-hover:scale-105",
          primary ? "bg-white/20" : TONE_CLASSES[tone].chip,
        )}
      >
        <Icon aria-hidden="true" className="size-[18px]" />
      </span>
      <span className="min-w-0">
        <span
          className={cn(
            "block truncate text-[13px] font-semibold sm:text-sm",
            !primary && "text-foreground",
          )}
        >
          {title}
        </span>
        <span
          className={cn(
            "block truncate text-[11px] sm:text-xs",
            primary
              ? "text-white"
              : warn
                ? "font-semibold text-warning-strong"
                : "text-muted-foreground",
          )}
        >
          {meta}
        </span>
      </span>
    </>
  );

  if (!href) {
    return (
      <div
        aria-disabled="true"
        className={cn(
          BASE,
          "cursor-not-allowed border border-dashed border-slate-200 bg-slate-50/70 opacity-80",
        )}
      >
        {body}
        <span className="absolute top-2 right-2 rounded-full bg-slate-200/80 px-1.5 text-[10px] leading-4 font-semibold tracking-wide text-slate-700 uppercase">
          Soon
        </span>
      </div>
    );
  }

  return (
    <Link
      href={href}
      className={cn(
        BASE,
        "hover:-translate-y-0.5",
        primary
          ? "bg-linear-to-br from-primary to-primary-dark text-white shadow-brand"
          : "border border-slate-200 bg-card hover:border-slate-300 hover:shadow-md",
      )}
    >
      {body}
    </Link>
  );
}
