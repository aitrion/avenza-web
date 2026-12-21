"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, MapPin } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { inputClass } from "@/components/forms/text-field";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useLocationHydrated, useLocationStore } from "@/stores/location-store";

import { pinCodeFormSchema, type PinCodeFormValues } from "../schemas";

/**
 * Lets a customer save their PIN code for shop discovery (jai-mata-di hero search
 * look). It calls no API yet: discovery by PIN code (GET /marketplace/shops?pinCode=…)
 * arrives with the marketplace milestone (M6).
 */
export function PinCodeForm({ className }: { className?: string }) {
  const pinCode = useLocationStore((state) => state.pinCode);
  const hasHydrated = useLocationHydrated();
  const setPinCode = useLocationStore((state) => state.setPinCode);
  const clearPinCode = useLocationStore((state) => state.clearPinCode);

  const form = useForm<PinCodeFormValues>({
    resolver: zodResolver(pinCodeFormSchema),
    defaultValues: { pinCode: "" },
  });

  // Show the saved PIN once it has been read from storage.
  useEffect(() => {
    if (hasHydrated) form.reset({ pinCode: pinCode ?? "" });
  }, [hasHydrated, pinCode, form]);

  const fieldError = form.formState.errors.pinCode;

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) => setPinCode(values.pinCode))}
      className={cn("flex flex-col gap-3", className)}
      aria-label="Your PIN code"
    >
      <label htmlFor="pin-code" className="text-sm font-semibold text-foreground">
        PIN code
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <MapPin
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-primary-dark"
          />
          <input
            id="pin-code"
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={6}
            placeholder="e.g. 110001"
            className={cn(inputClass, "h-14 rounded-2xl pl-12 text-lg tracking-wider")}
            aria-invalid={fieldError ? true : undefined}
            aria-describedby={fieldError ? "pin-code-error" : "pin-code-hint"}
            {...form.register("pinCode")}
          />
        </div>
        <Button type="submit" size="xl" className="h-14 rounded-2xl">
          Save PIN code
        </Button>
      </div>
      {fieldError ? (
        <p id="pin-code-error" className="text-sm font-medium text-destructive">
          {fieldError.message}
        </p>
      ) : (
        <p id="pin-code-hint" className="text-sm text-muted-foreground">
          We use it to show shops near you. It is saved on this device only.
        </p>
      )}

      <div role="status" aria-live="polite" className="text-sm">
        {hasHydrated && pinCode ? (
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-emerald-800">
            <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
            <p>
              Saved PIN code: <strong className="font-mono">{pinCode}</strong>. Shops near you
              appear here when the marketplace opens.
            </p>
            <Button
              type="button"
              variant="link"
              className="h-auto p-0 text-emerald-800"
              onClick={() => clearPinCode()}
            >
              Clear
            </Button>
          </div>
        ) : null}
      </div>
    </form>
  );
}
