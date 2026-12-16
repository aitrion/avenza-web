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
