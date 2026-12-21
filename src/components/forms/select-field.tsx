import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

import { describedBy, FieldShell, inputClass, type FieldShellProps } from "./text-field";

export interface SelectOption {
  value: string;
  label: string;
}

export type SelectFieldProps = Omit<ComponentProps<"select">, "id" | "children"> &
  Omit<FieldShellProps, "children" | "className"> & {
    options: readonly SelectOption[];
    /** Adds a first, empty option (e.g. "Choose a state"). */
    placeholder?: string;
    className?: string;
    selectClassName?: string;
  };

/**
 * A labelled native `<select>` (jai-mata-di forms use native selects): the
 * phone's own picker on touch devices, full keyboard support, nothing to load.
 * Spread React Hook Form's `register(...)` into it.
 */
export function SelectField({
  id,
  label,
  error,
  hint,
  labelSuffix,
  options,
  placeholder,
  className,
  selectClassName,
  ...selectProps
}: SelectFieldProps) {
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
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error, hint)}
          className={cn(inputClass, "appearance-none pr-10", selectClassName)}
          {...selectProps}
        >
          {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
      </div>
    </FieldShell>
  );
}
