import { z } from "zod";

/**
 * Zod schemas for the backend's response envelopes (avenza-backend
 * docs/API_CONVENTIONS.md). Objects strip unknown keys, so new response fields
 * added within /api/v1 never break the client.
 */

/** One entry of `error.details` for `validation_failed`. */
export const fieldErrorSchema = z.object({
  field: z.string(),
  rule: z.string(),
  message: z.string(),
});
export type FieldError = z.infer<typeof fieldErrorSchema>;

/** The single shape of every error response. */
export const errorEnvelopeSchema = z.object({
  error: z.object({
    code: z.string().min(1),
    message: z.string(),
    details: z.unknown().optional(),
    requestId: z.string().optional(),
  }),
});
export type ErrorEnvelope = z.infer<typeof errorEnvelopeSchema>;

/** Offset pagination metadata on list responses. */
export const pageMetaSchema = z.object({
  page: z.number().int(),
  pageSize: z.number().int(),
  totalItems: z.number().int(),
  totalPages: z.number().int(),
});
export type PageMeta = z.infer<typeof pageMetaSchema>;

/** `{ data: T }` */
export function dataEnvelopeSchema<T extends z.ZodType>(data: T) {
  return z.object({ data });
}

/** `{ data: T[], meta: PageMeta }` */
export function pageEnvelopeSchema<T extends z.ZodType>(item: T) {
  return z.object({ data: z.array(item), meta: pageMetaSchema });
}
