import { z } from "zod";

/**
 * Shared Zod primitives matching avenza-backend docs/API_CONVENTIONS.md.
 * Feature-specific schemas live in their feature folder.
 */

/** 24-character hex MongoDB ObjectId, used for every ID in API paths and bodies. */
export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Must be a 24-character hexadecimal ID.");

/** Indian PIN code: six digits, never starting with 0. */
export const pinCodeSchema = z
  .string()
  .trim()
  .regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit PIN code.");

/** Phone number in E.164 format, e.g. +919876543210. */
export const e164PhoneSchema = z
  .string()
  .trim()
  .regex(/^\+[1-9][0-9]{7,14}$/, "Enter the phone number with country code, e.g. +919876543210.");

/** Money as an integer number of paise. */
export const paiseSchema = z.number().int().refine(Number.isSafeInteger, "Amount is out of range.");

/** Removes spaces, dashes and brackets people type in phone numbers. */
export function normalisePhoneInput(value: string): string {
  return value.replace(/[\s\-()]/g, "");
}

/** D5: a 10-digit Indian mobile number or E.164 (the backend normalises to +91…). */
export const PHONE_PATTERN = /^(?:[6-9]\d{9}|\+[1-9]\d{7,14})$/;

const PHONE_MESSAGE = "Enter a 10-digit mobile number or +91…";

/** A required phone input: spaces and dashes removed, then D5's format. */
export const phoneInputSchema = z
  .string()
  .trim()
  .min(1, "Enter a phone number.")
  .transform(normalisePhoneInput)
  .refine((value) => PHONE_PATTERN.test(value), PHONE_MESSAGE);

/** An optional phone input: `""` when empty, otherwise D5's format. */
export const optionalPhoneInputSchema = z
  .string()
  .trim()
  .transform(normalisePhoneInput)
  .refine((value) => value === "" || PHONE_PATTERN.test(value), PHONE_MESSAGE);

/** An optional email input: `""` when empty. */
export const optionalEmailInputSchema = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || z.email().safeParse(value).success,
    "Enter a valid email address.",
  );

/**
 * GSTIN: 2-digit state code, 10-character PAN, entity number, "Z", check
 * character. Format only; the checksum is the backend's job.
 */
export const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

/** An optional GSTIN input, upper-cased: `""` when empty. */
export const optionalGstinInputSchema = z
  .string()
  .trim()
  .transform((value) => value.toUpperCase())
  .refine(
    (value) => value === "" || GSTIN_PATTERN.test(value),
    "Enter a valid 15-character GSTIN, e.g. 27ABCDE1234F1Z5.",
  );

/** A calendar date as the API sends it: "YYYY-MM-DD". */
export const isoDateSchema = z.iso.date();
