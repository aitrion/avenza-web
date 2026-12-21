import { z } from "zod";

import { pinCodeSchema } from "@/validations/common";

import type { Address, ShopLocation } from "./schemas";

/*
 * Form pieces shared by the onboard/edit shop form (platform admin) and the shop
 * profile form (business). Field paths mirror the API body (`address.pinCode`,
 * `location.lat`), so backend `validation_failed` errors land on the right field.
 */

export const addressFormSchema = z.object({
  line1: z
    .string()
    .trim()
    .min(1, "Enter the building and street.")
    .max(200, "Use at most 200 characters."),
  line2: z.string().trim().max(200, "Use at most 200 characters."),
  city: z.string().trim().min(1, "Enter the city or town.").max(100, "Use at most 100 characters."),
  district: z.string().trim().min(1, "Enter the district.").max(100, "Use at most 100 characters."),
  state: z.string().min(1, "Choose the state or union territory."),
  pinCode: pinCodeSchema,
});
export type AddressFormInput = z.input<typeof addressFormSchema>;
export type AddressFormOutput = z.output<typeof addressFormSchema>;

export const EMPTY_ADDRESS: AddressFormInput = {
  line1: "",
  line2: "",
  city: "",
  district: "",
  state: "",
  pinCode: "",
};

export function addressToForm(address: Address): AddressFormInput {
  return { ...address, line2: address.line2 ?? "" };
}

/** The API body: an empty second line is sent as null. */
export function addressToBody(address: AddressFormOutput): Address {
  return { ...address, line2: address.line2 === "" ? null : address.line2 };
}

function coordinate(value: string, min: number, max: number): boolean {
  if (!/^-?\d{1,3}(\.\d+)?$/.test(value)) return false;
  const number = Number(value);
  return number >= min && number <= max;
}

/** Optional map location: both empty (no location) or both valid coordinates. */
export const locationFormSchema = z
  .object({ lat: z.string().trim(), lng: z.string().trim() })
  .superRefine((value, ctx) => {
    if (value.lat === "" && value.lng === "") return;
    if (!coordinate(value.lat, -90, 90)) {
      ctx.addIssue({
        code: "custom",
        path: ["lat"],
        message: "Enter a latitude between -90 and 90.",
      });
    }
    if (!coordinate(value.lng, -180, 180)) {
      ctx.addIssue({
        code: "custom",
        path: ["lng"],
        message: "Enter a longitude between -180 and 180.",
      });
    }
  })
  .transform((value): ShopLocation =>
    value.lat === "" && value.lng === ""
      ? null
      : { lat: Number(value.lat), lng: Number(value.lng) },
  );
export type LocationFormInput = z.input<typeof locationFormSchema>;

export function locationToForm(location: ShopLocation): LocationFormInput {
  return location ? { lat: String(location.lat), lng: String(location.lng) } : { lat: "", lng: "" };
}

/** "" → null, for nullable text fields in PATCH bodies. */
export function emptyToNull(value: string): string | null {
  return value === "" ? null : value;
}
