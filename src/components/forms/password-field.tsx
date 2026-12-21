"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";

import { describedBy, FieldShell, inputClass, type TextFieldProps } from "./text-field";

/** A labelled password input with a show/hide toggle (jai-mata-di PasswordInput). */
export function PasswordField({
  id,
  label,
  error,
  hint,
  labelSuffix,
  className,
  inputClassName,
  ...inputProps
}: Omit<TextFieldProps, "type">) {
  const [visible, setVisible] = useState(false);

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
        <input
          id={id}
          type={visible ? "text" : "password"}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error, hint)}
          className={cn(inputClass, "pr-12", inputClassName)}
          {...inputProps}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          aria-controls={id}
          className="absolute top-1/2 right-1.5 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
        >
          {visible ? (
            <EyeOff aria-hidden="true" className="size-5" />
          ) : (
            <Eye aria-hidden="true" className="size-5" />
          )}
        </button>
      </div>
    </FieldShell>
  );
}
