import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { riseDelay, TONE_CLASSES, type Tone } from "./tones";

interface KpiTileProps {
  label: string;
  /** Already formatted (formatPaise, counts). Server values only. */
  value: ReactNode;
  icon: LucideIcon;
  tone?: Tone;
  /** Small line under the value, e.g. "vs last month" or "Available in M5". */
  sub?: ReactNode;
  /** Entrance stagger in ms. */
  delay?: number;
  className?: string;
}

/** A toned headline number (jai-mata-di `Kpi`): label, icon chip, big value, sub line. */
export function KpiTile({
  label,
  value,
  icon: Icon,
  tone = "sky",
  sub,
  delay = 0,
  className,
}: KpiTileProps) {
  const toneClasses = TONE_CLASSES[tone];
  return (
    <div
      style={riseDelay(delay)}
      className={cn(
        "group relative dash-rise overflow-hidden card-surface p-4 transition hover:-translate-y-0.5 hover:shadow-md sm:p-5",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute -top-8 -right-8 size-24 rounded-full transition group-hover:scale-110",
          toneClasses.blob,
        )}
      />
      <div className="relative flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground sm:text-sm">{label}</p>
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-xl",
            toneClasses.chip,
          )}
        >
          <Icon aria-hidden="true" className="size-[18px]" />
        </span>
      </div>
      <p className="relative mt-1 truncate text-xl font-bold tracking-tight text-foreground tabular-nums sm:mt-2 sm:text-[1.75rem]">
        {value}
      </p>
      {sub ? (
        <div className="relative mt-1.5 text-[11px] text-muted-foreground sm:text-xs">{sub}</div>
      ) : null}
    </div>
  );
}
