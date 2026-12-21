import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

import { describedBy, FieldShell, inputClass, type FieldShellProps } from "./text-field";

export type TextareaFieldProps = Omit<ComponentProps<"textarea">, "id"> &
  Omit<FieldShellProps, "children" | "className"> & {
    className?: string;
    textareaClassName?: string;
  };

/** A labelled multi-line input with field-level errors. Spread `register(...)` into it. */
export function TextareaField({
  id,
  label,
  error,
  hint,
  labelSuffix,
  className,
  textareaClassName,
  rows = 3,
  ...textareaProps
}: TextareaFieldProps) {
  return (
    <FieldShell
      id={id}
      label={label}
      error={error}
      hint={hint}
      labelSuffix={labelSuffix}
      className={className}
    >
      <textarea
        id={id}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={cn(inputClass, "h-auto min-h-24 resize-y py-3", textareaClassName)}
        {...textareaProps}
      />
    </FieldShell>
  );
}
