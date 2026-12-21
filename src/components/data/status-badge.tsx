import type { LucideIcon } from "lucide-react";
import { AlertTriangle, CheckCircle2, Circle, Clock, Info, XCircle } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export type StatusTone = "success" | "warning" | "danger" | "info" | "neutral" | "pending";

const TONES: Record<StatusTone, { className: string; icon: LucideIcon }> = {
  success: { className: "bg-emerald-50 text-emerald-700 ring-emerald-200", icon: CheckCircle2 },
  warning: { className: "bg-amber-50 text-amber-800 ring-amber-200", icon: AlertTriangle },
  danger: { className: "bg-red-50 text-red-700 ring-red-200", icon: XCircle },
  info: { className: "bg-sky-50 text-sky-700 ring-sky-200", icon: Info },
  pending: { className: "bg-violet-50 text-violet-700 ring-violet-200", icon: Clock },
  neutral: { className: "bg-slate-100 text-slate-700 ring-slate-200", icon: Circle },
};

interface StatusBadgeProps {
  tone: StatusTone;
  children: ReactNode;
  /** Replace the tone's default icon. Pass `null` for text only (the text must still say the status). */
  icon?: LucideIcon | null;
  className?: string;
}

/**
 * Pill for a status (paid, pending, suspended…). Always icon plus text, never
 * colour alone; text uses the -700/-800 shade on its tint (WCAG AA).
 */
export function StatusBadge({ tone, children, icon, className }: StatusBadgeProps) {
  const { className: toneClass, icon: DefaultIcon } = TONES[tone];
  const Icon = icon === undefined ? DefaultIcon : icon;
  return (
    <span
      className={cn(
        "inline-flex w-fit shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset",
        toneClass,
        className,
      )}
    >
      {Icon ? <Icon aria-hidden="true" className="size-3.5" /> : null}
      {children}
    </span>
  );
}
