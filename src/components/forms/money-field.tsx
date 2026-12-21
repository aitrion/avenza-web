import { cn } from "@/lib/utils";

import { describedBy, FieldShell, inputClass, type TextFieldProps } from "./text-field";

/**
 * A rupee amount input with a "₹" prefix. The value stays a string ("120.50");
 * convert it with `rupeesToPaise` at the schema boundary, never with float maths.
 * Spread React Hook Form's `register(...)` into it.
 */
export function MoneyField({
  id,
  label,
  error,
  hint,
  labelSuffix,
  className,
  inputClassName,
  ...inputProps
}: Omit<TextFieldProps, "type" | "inputMode">) {
  return (
    <FieldShell
      id={id}
      label={label}
      error={error}
      hint={hint}
      labelSuffix={labelSuffix}
      className={className}
    >
      <div className="relative">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-base font-semibold text-muted-foreground"
        >
          ₹
        </span>
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error, hint)}
          className={cn(inputClass, "pl-9 tabular-nums", inputClassName)}
          {...inputProps}
        />
      </div>
    </FieldShell>
  );
}
