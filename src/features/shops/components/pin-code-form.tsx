"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, MapPin } from "lucide-react";
import { useEffect, useId } from "react";
import { useForm } from "react-hook-form";

import { inputClass } from "@/components/forms/text-field";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { pinCodeFormSchema, type PinCodeFormValues } from "../schemas";
import { usePinCode } from "../use-pin-code";

interface PinCodeFormProps {
  className?: string;
  /** "hero" is the large home-page search; "compact" fits a dialog or a page bar. */
  size?: "hero" | "compact";
  /** Called after a valid PIN code is saved, e.g. to open the shops list. */
  onSaved?: (pinCode: string) => void;
  /** Label of the submit button. */
  submitLabel?: string;
}

/**
 * The customer's PIN code for shop discovery (jai-mata-di hero search look).
 * Saved on the device and, when signed in, on the account (`usePinCode`).
 */
export function PinCodeForm({
  className,
  size = "hero",
  onSaved,
  submitLabel = "Save PIN code",
}: PinCodeFormProps) {
  const { pinCode, hydrated, signedIn, save, clear } = usePinCode();
  const id = useId();
  const inputId = `pin-code${id.replace(/:/g, "")}`;
  const hero = size === "hero";

  const form = useForm<PinCodeFormValues>({
    resolver: zodResolver(pinCodeFormSchema),
    defaultValues: { pinCode: "" },
  });

  // Show the saved PIN once it has been read from storage.
  useEffect(() => {
    if (hydrated) form.reset({ pinCode: pinCode ?? "" });
  }, [hydrated, pinCode, form]);

  const fieldError = form.formState.errors.pinCode;

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) => {
        save(values.pinCode);
        onSaved?.(values.pinCode);
      })}
      className={cn("flex flex-col gap-3", className)}
      aria-label="Your PIN code"
    >
      <label htmlFor={inputId} className="text-sm font-semibold text-foreground">
        PIN code
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <MapPin
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-primary-dark"
          />
          <input
            id={inputId}
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={6}
            placeholder="e.g. 110001"
            className={cn(
              inputClass,
              "pl-12 tracking-wider",
              hero ? "h-14 rounded-2xl text-lg" : "h-12",
            )}
            aria-invalid={fieldError ? true : undefined}
            aria-describedby={fieldError ? `${inputId}-error` : `${inputId}-hint`}
            {...form.register("pinCode")}
          />
        </div>
        <Button type="submit" size="xl" className={cn(hero ? "h-14 rounded-2xl" : "h-12")}>
          {submitLabel}
        </Button>
      </div>
      {fieldError ? (
        <p id={`${inputId}-error`} className="text-sm font-medium text-destructive">
          {fieldError.message}
        </p>
      ) : (
        <p id={`${inputId}-hint`} className="text-sm text-muted-foreground">
          {signedIn
            ? "We use it to show shops near you. It's saved on this device and in your account."
            : "We use it to show shops near you. It's saved on this device."}
        </p>
      )}

      <div role="status" aria-live="polite" className="text-sm">
        {pinCode ? (
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-emerald-800">
            <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
            <p>
              Saved PIN code: <strong className="font-mono">{pinCode}</strong>
            </p>
            <Button
              type="button"
              variant="link"
              className="h-auto p-0 text-emerald-800"
              onClick={() => clear()}
            >
              Clear
            </Button>
          </div>
        ) : null}
      </div>
    </form>
  );
}
