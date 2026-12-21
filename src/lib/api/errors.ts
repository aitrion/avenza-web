import { fieldErrorSchema, type FieldError } from "./envelope";

/** Generic error codes the backend documents (API_CONVENTIONS.md). Domain codes are added per module. */
export const SERVER_ERROR_CODES = [
  "bad_request",
  "validation_failed",
  "unauthorized",
  "forbidden",
  "not_found",
  "method_not_allowed",
  "conflict",
  "payload_too_large",
  "unsupported_media_type",
  "rate_limited",
  "internal_error",
  "service_unavailable",
] as const;
export type ServerErrorCode = (typeof SERVER_ERROR_CODES)[number];

/**
 * Codes produced by this client, never by the server:
 * - `network_error`: the request never got an HTTP response.
 * - `timeout`: no response within the client timeout.
 * - `invalid_response`: a response arrived but did not match the expected schema.
 */
export const CLIENT_ERROR_CODES = ["network_error", "timeout", "invalid_response"] as const;
export type ClientErrorCode = (typeof CLIENT_ERROR_CODES)[number];

/** Unknown domain codes are still valid strings: clients must treat them as a generic error. */
export type ApiErrorCode = ServerErrorCode | ClientErrorCode | (string & {});

export interface ApiErrorInit {
  /** HTTP status, or 0 when no response was received. */
  status: number;
  code: ApiErrorCode;
  /** Safe to show to end users. */
  message: string;
  details?: unknown;
  requestId?: string | undefined;
  /** Seconds to wait before retrying, from `Retry-After` (429 rate_limited, 503). */
  retryAfterSeconds?: number | undefined;
  cause?: unknown;
}

/** The one error type every API call rejects with (except caller-initiated aborts). */
export class ApiError extends Error {
  override readonly name = "ApiError";
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly details: unknown;
  readonly requestId: string | undefined;
  readonly retryAfterSeconds: number | undefined;

  constructor(init: ApiErrorInit) {
    super(init.message, init.cause === undefined ? undefined : { cause: init.cause });
    this.status = init.status;
    this.code = init.code;
    this.details = init.details;
    this.requestId = init.requestId;
    this.retryAfterSeconds = init.retryAfterSeconds;
  }

  /** Field-level errors for `validation_failed`; empty for every other code. */
  get fieldErrors(): FieldError[] {
    if (!Array.isArray(this.details)) return [];
    return this.details.flatMap((item) => {
      const parsed = fieldErrorSchema.safeParse(item);
      return parsed.success ? [parsed.data] : [];
    });
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/**
 * Maps backend field errors to `{ "address.pinCode": "Must be exactly 6 characters." }`.
 * Backend field paths use dots, which match React Hook Form paths, so each entry
 * can go straight to `form.setError(field, { message })`.
 */
export function getFieldErrors(error: unknown): Record<string, string> {
  if (!isApiError(error)) return {};
  const result: Record<string, string> = {};
  for (const { field, message } of error.fieldErrors) {
    result[field] ??= message;
  }
  return result;
}

const STATUS_FALLBACK_CODES: Record<number, ServerErrorCode> = {
  400: "bad_request",
  401: "unauthorized",
  403: "forbidden",
  404: "not_found",
  405: "method_not_allowed",
  409: "conflict",
  413: "payload_too_large",
  415: "unsupported_media_type",
  429: "rate_limited",
};

/** Used when an error response is not the backend's envelope (for example, the proxy could not reach the API). */
export function fallbackCodeForStatus(status: number): ServerErrorCode {
  if (status >= 500) return "service_unavailable";
  return STATUS_FALLBACK_CODES[status] ?? "bad_request";
}

/** User-safe messages for errors that carry no server message. */
export const FALLBACK_MESSAGES: Record<
  ClientErrorCode | "service_unavailable" | "default",
  string
> = {
  network_error: "We couldn't reach AVENZA. Check your connection and try again.",
  timeout: "The request took too long. Please try again.",
  invalid_response: "We received an unexpected response. Please try again.",
  service_unavailable: "The service is temporarily unavailable. Please try again shortly.",
  default: "Something went wrong. Please try again.",
};
