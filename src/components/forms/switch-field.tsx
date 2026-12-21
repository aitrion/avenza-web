"use client";

import type { ReactNode } from "react";

import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

interface SwitchFieldProps {
  id: string;
  label: ReactNode;
  /** What turning it on does, under the label. */
  description?: ReactNode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * A labelled on/off row: label and description on the left, the switch on the
 * right. The whole label is clickable; the switch states "On"/"Off" in text too,
 * so the state is never colour alone. With React Hook Form, use a `Controller`.
 */
export function SwitchField({
  id,
  label,
  description,
  checked,
  onCheckedChange,
  disabled = false,
  className,
}: SwitchFieldProps) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-card p-3.5 sm:p-4",
        disabled && "bg-surface-2",
        className,
      )}
    >
      <div className="min-w-0">
        <label
          htmlFor={id}
          className={cn("text-sm font-semibold text-foreground", !disabled && "cursor-pointer")}
        >
          {label}
        </label>
        {description ? (
          <p id={`${id}-description`} className="mt-0.5 text-sm text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-2 pt-0.5">
        <span
          aria-hidden="true"
          className="w-7 text-right text-xs font-semibold text-muted-foreground"
        >
          {checked ? "On" : "Off"}
        </span>
        <Switch
          id={id}
          checked={checked}
          onCheckedChange={onCheckedChange}
          disabled={disabled}
          aria-describedby={description ? `${id}-description` : undefined}
        />
      </div>
    </div>
  );
}
