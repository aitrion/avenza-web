import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

export const inputClass =
  "h-12 w-full min-w-0 rounded-xl border border-input bg-card px-4 text-base text-foreground shadow-xs transition-[border-color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60 read-only:bg-surface-2 aria-invalid:border-destructive aria-invalid:ring-destructive/15";

export interface FieldShellProps {
  id: string;
  label: ReactNode;
  /** Field-level error, shown under the input and linked with aria-describedby. */
  error?: string | undefined;
  hint?: ReactNode;
  /** Shown after the label, e.g. "(optional)". */
  labelSuffix?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Label, control, hint and error, wired for screen readers (jai-mata-di form look). */
export function FieldShell({
  id,
  label,
  error,
  hint,
  labelSuffix,
  className,
  children,
}: FieldShellProps) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={id} className="text-sm font-semibold text-foreground">
        {label}
        {labelSuffix ? (
          <span className="ml-1 font-normal text-muted-foreground">{labelSuffix}</span>
        ) : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** aria-describedby for a field rendered by FieldShell. */
export function describedBy(id: string, error?: string, hint?: ReactNode): string | undefined {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}

export type TextFieldProps = Omit<ComponentProps<"input">, "id"> &
  Omit<FieldShellProps, "children" | "className"> & {
    /** Classes for the wrapper. */
    className?: string;
    inputClassName?: string;
  };

/** A labelled text input. Spread React Hook Form's `register(...)` into it. */
export function TextField({
  id,
  label,
  error,
  hint,
  labelSuffix,
  className,
  inputClassName,
  ...inputProps
}: TextFieldProps) {
  return (
    <FieldShell
      id={id}
      label={label}
      error={error}
      hint={hint}
      labelSuffix={labelSuffix}
      className={className}
    >
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={cn(inputClass, inputClassName)}
        {...inputProps}
      />
    </FieldShell>
  );
}
