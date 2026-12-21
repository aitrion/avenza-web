import { AlertTriangle, CheckCircle2, Info, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type AlertTone = "error" | "info" | "success";

const TONES: Record<AlertTone, { icon: LucideIcon; className: string; iconClass: string }> = {
  error: {
    icon: AlertTriangle,
    className: "border-red-200 bg-red-50",
    iconClass: "text-destructive",
  },
  info: { icon: Info, className: "border-sky-200 bg-sky-50", iconClass: "text-primary-dark" },
  success: {
    icon: CheckCircle2,
    className: "border-emerald-200 bg-emerald-50",
    iconClass: "text-success-strong",
  },
};

interface FormAlertProps {
  tone?: AlertTone;
  title?: string;
  children: ReactNode;
  /** Buttons or links under the message (e.g. "Verify your email"). */
  action?: ReactNode;
  className?: string;
}

/** Form-level message above or below a form. Errors are announced (role="alert"). */
export function FormAlert({ tone = "error", title, children, action, className }: FormAlertProps) {
  const { icon: Icon, className: toneClass, iconClass } = TONES[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex gap-3 rounded-xl border px-4 py-3 text-sm text-foreground",
        toneClass,
        className,
      )}
    >
      <Icon aria-hidden="true" className={cn("mt-0.5 size-5 shrink-0", iconClass)} />
      <div className="flex min-w-0 flex-col gap-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div>{children}</div>
        {action ? <div className="mt-1 flex flex-wrap gap-2">{action}</div> : null}
      </div>
    </div>
  );
}
