"use client";

import { useFormContext, useWatch } from "react-hook-form";

import { SelectField } from "@/components/forms/select-field";
import { TextField } from "@/components/forms/text-field";
import { INDIAN_STATES, INDIAN_UNION_TERRITORIES } from "@/lib/constants/indian-states";

import type { AddressFormInput } from "../form-schemas";

const STATE_OPTIONS = [
  ...INDIAN_STATES.map((state) => ({ value: state, label: state })),
  ...INDIAN_UNION_TERRITORIES.map((state) => ({ value: state, label: `${state} (UT)` })),
];

interface AddressFieldsProps {
  /** Prefix for input ids, unique per page. */
  idPrefix: string;
  readOnly?: boolean;
}

/**
 * Address inputs (line 1, line 2, city, district, state, PIN code) for any form
 * whose values have an `address` object. Use inside React Hook Form's
 * `FormProvider`.
 */
export function AddressFields({ idPrefix, readOnly = false }: AddressFieldsProps) {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<{ address: AddressFormInput }>();
  const current = useWatch({ control, name: "address.state" });
  // Keep a saved value that isn't in our list (older data) selectable.
  const options =
    current && !STATE_OPTIONS.some((option) => option.value === current)
      ? [{ value: current, label: current }, ...STATE_OPTIONS]
      : STATE_OPTIONS;
  const fieldErrors = errors.address;

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <TextField
        id={`${idPrefix}-line1`}
        label="Address line 1"
        labelSuffix="*"
        autoComplete="address-line1"
        placeholder="Shop number, building, street"
        readOnly={readOnly}
        error={fieldErrors?.line1?.message}
        className="sm:col-span-2"
        {...register("address.line1")}
      />
      <TextField
        id={`${idPrefix}-line2`}
        label="Address line 2"
        labelSuffix="(optional)"
        autoComplete="address-line2"
        placeholder="Area, landmark"
        readOnly={readOnly}
        error={fieldErrors?.line2?.message}
        className="sm:col-span-2"
        {...register("address.line2")}
      />
      <TextField
        id={`${idPrefix}-city`}
        label="City or town"
        labelSuffix="*"
        autoComplete="address-level2"
        readOnly={readOnly}
        error={fieldErrors?.city?.message}
        {...register("address.city")}
      />
      <TextField
        id={`${idPrefix}-district`}
        label="District"
        labelSuffix="*"
        readOnly={readOnly}
        error={fieldErrors?.district?.message}
        {...register("address.district")}
      />
      <SelectField
        id={`${idPrefix}-state`}
        label="State or union territory"
        labelSuffix="*"
        autoComplete="address-level1"
        placeholder="Choose…"
        options={options}
        disabled={readOnly}
        error={fieldErrors?.state?.message}
        {...register("address.state")}
      />
      <TextField
        id={`${idPrefix}-pin`}
        label="PIN code"
        labelSuffix="*"
        inputMode="numeric"
        autoComplete="postal-code"
        maxLength={6}
        placeholder="6 digits"
        readOnly={readOnly}
        error={fieldErrors?.pinCode?.message}
        {...register("address.pinCode")}
      />
    </div>
  );
}
