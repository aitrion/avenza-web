"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MapPin } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useLocationHydrated, useLocationStore } from "@/stores/location-store";

import { pinCodeFormSchema, type PinCodeFormValues } from "../schemas";

/**
 * Lets a customer save their PIN code for shop discovery. Foundation example of
 * React Hook Form + Zod + a persisted Zustand store. It calls no API: discovery
 * by PIN code (GET /marketplace/shops?pinCode=…) arrives with the marketplace phase.
 */
export function PinCodeForm() {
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
      className="flex flex-col gap-4"
      aria-label="Your PIN code"
    >
      <Field data-invalid={fieldError ? true : undefined}>
        <FieldLabel htmlFor="pin-code">PIN code</FieldLabel>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="pin-code"
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={6}
            placeholder="e.g. 110001"
            className="h-11 text-base sm:max-w-48"
            aria-invalid={fieldError ? true : undefined}
            aria-describedby={fieldError ? "pin-code-error" : "pin-code-hint"}
            {...form.register("pinCode")}
          />
          <Button type="submit" className="h-11">
            <MapPin aria-hidden="true" />
            Save PIN code
          </Button>
        </div>
        {fieldError ? (
          <FieldError id="pin-code-error" errors={[fieldError]} />
        ) : (
          <FieldDescription id="pin-code-hint">
            We use it to show shops near you. It is saved on this device only.
          </FieldDescription>
        )}
      </Field>

      <div role="status" aria-live="polite" className="text-sm">
        {hasHydrated && pinCode ? (
          <div className="flex flex-wrap items-center gap-2">
            <p>
              Saved PIN code: <strong className="font-mono">{pinCode}</strong>. Shop discovery near
              you arrives with the marketplace phase.
            </p>
            <Button
              type="button"
              variant="link"
              className="h-auto p-0"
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
