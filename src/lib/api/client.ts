import type { z } from "zod";

import { canRefresh, getAccessToken, refreshAccessToken } from "./auth-bridge";
import {
  dataEnvelopeSchema,
  errorEnvelopeSchema,
  pageEnvelopeSchema,
  pageMetaSchema,
  type PageMeta,
} from "./envelope";
import { ApiError, fallbackCodeForStatus, FALLBACK_MESSAGES } from "./errors";
import { createRequestId } from "./request-id";

/**
 * The single HTTP client for the AVENZA API. It is the only module allowed to
 * call `fetch` (enforced by ESLint).
 *
 * Requests go to the same-origin `/api/v1`, which Next.js proxies to the Go API
 * (see next.config.ts). Every call:
 * - sends `X-Request-ID`, `X-Client: web` and, when signed in, `Authorization: Bearer …`;
 * - parses the success envelope with the caller's Zod schema;
 * - rejects with `ApiError` for every failure, normalised to the backend's error
 *   envelope (caller aborts are re-thrown unchanged so TanStack Query can cancel);
 * - on a 401 for an expired or missing access token, joins a single in-flight
 *   token refresh and retries once.
 */

export const API_BASE_PATH = "/api/v1";
/** Sent on every request; the backend uses it to choose cookie (web) or body (mobile) refresh tokens. */
export const CLIENT_HEADER_VALUE = "web";
export const DEFAULT_TIMEOUT_MS = 20_000;

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
export type QueryValue = string | number | boolean | null | undefined;

export interface ApiRequestOptions {
  method?: HttpMethod;
  /** Query parameters. `null` and `undefined` values are omitted. */
  query?: Record<string, QueryValue>;
  /** JSON body. Sent with `Content-Type: application/json`. */
  body?: unknown;
  signal?: AbortSignal;
  headers?: Record<string, string>;
  /** Required by POST /shops/{shopId}/bills and POST /orders. One UUID per logical attempt, reused on retry. */
  idempotencyKey?: string;
  /**
   * Non-2xx statuses whose body is still a success envelope. The only known case
   * is GET /health, which answers 503 with `{ data }` when a dependency is down.
   */
  acceptStatuses?: readonly number[];
  timeoutMs?: number;
  /** Do not refresh and retry on 401 (for the auth endpoints themselves). */
  skipAuthRefresh?: boolean;
}

/** Internal: how a successful body is read. `apiRequestBlob` and `apiRequestFile` set "blob". */
interface SendOptions extends ApiRequestOptions {
  responseType?: "json" | "blob";
  /** The `Accept` header for a blob request. */
  accept?: string;
}

export interface ApiResponse<T> {
  data: T;
  status: number;
  requestId: string;
}

export interface ApiPageResponse<T> extends ApiResponse<T[]> {
  meta: PageMeta;
}

interface RawResponse {
  status: number;
  requestId: string;
  /** Parsed JSON, `undefined` for an empty body, or the `NOT_JSON` marker. */
  body: unknown;
  /** From the `Retry-After` header (429 and 503), in seconds. */
  retryAfterSeconds?: number | undefined;
  headers?: Headers;
}

/**
 * 401 codes that mean "the access token is missing, invalid or expired", so a
 * refresh can fix them. Domain 401s such as `invalid_credentials` (wrong current
 * password) are final and must not trigger a refresh or a retry.
 */
const SESSION_ERROR_CODES = new Set(["unauthorized", "token_expired", "token_invalid"]);

function isSessionError(body: unknown): boolean {
  const envelope = errorEnvelopeSchema.safeParse(body);
  return !envelope.success || SESSION_ERROR_CODES.has(envelope.data.error.code);
}

/** `Retry-After` is either delta-seconds or an HTTP date. Returns whole seconds, or undefined. */
export function parseRetryAfter(
  value: string | null,
  now: number = Date.now(),
): number | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (/^\d+$/.test(trimmed)) return Number(trimmed);
  const date = Date.parse(trimmed);
  if (Number.isNaN(date)) return undefined;
  return Math.max(0, Math.ceil((date - now) / 1000));
}

const NOT_JSON = Symbol("not-json");

/** Fetches `path` and parses `{ data }` with `schema`. */
export async function apiRequest<S extends z.ZodType>(
  path: string,
  schema: S,
  options: ApiRequestOptions = {},
): Promise<ApiResponse<z.output<S>>> {
  const raw = await send(path, options);
  // 204, or a 202 with no body (POST /auth/resend-otp, /auth/forgot-password).
  if (raw.status === 204 || raw.body === undefined) {
    const empty = schema.safeParse(undefined);
    if (!empty.success) throw invalidResponse(raw, empty.error);
    return { data: empty.data, status: raw.status, requestId: raw.requestId };
  }
  const parsed = dataEnvelopeSchema(schema).safeParse(raw.body);
  if (!parsed.success) throw invalidResponse(raw, parsed.error);
  const { data } = parsed.data as { data: z.output<S> };
  return { data, status: raw.status, requestId: raw.requestId };
}

/** Fetches a paginated list and parses `{ data: T[], meta }` with the item schema. */
export async function apiRequestPage<S extends z.ZodType>(
  path: string,
  itemSchema: S,
  options: ApiRequestOptions = {},
): Promise<ApiPageResponse<z.output<S>>> {
  const raw = await send(path, options);
  const parsed = pageEnvelopeSchema(itemSchema).safeParse(raw.body);
  if (!parsed.success) throw invalidResponse(raw, parsed.error);
  return {
    data: parsed.data.data as z.output<S>[],
    meta: parsed.data.meta,
    status: raw.status,
    requestId: raw.requestId,
  };
}

/**
 * Fetches a paginated list that carries an extra top-level object next to
 * `data` and `meta`, such as GET …/bills and GET …/khata (`summary`) or
 * GET …/orders (`counts`, with `summaryKey: "counts"`). It is returned as `summary`.
 */
export async function apiRequestPageWithSummary<S extends z.ZodType, U extends z.ZodType>(
  path: string,
  itemSchema: S,
  summarySchema: U,
  options: ApiRequestOptions & { summaryKey?: string } = {},
): Promise<ApiPageResponse<z.output<S>> & { summary: z.output<U> }> {
  const { summaryKey = "summary", ...requestOptions } = options;
  const raw = await send(path, requestOptions);
  const parsed = pageEnvelopeSchema(itemSchema)
    .extend({ [summaryKey]: summarySchema })
    .safeParse(raw.body);
  if (!parsed.success) throw invalidResponse(raw, parsed.error);
  const body = parsed.data as { data: z.output<S>[]; meta: PageMeta } & Record<string, unknown>;
  return {
    data: body.data,
    meta: body.meta,
    summary: body[summaryKey] as z.output<U>,
    status: raw.status,
    requestId: raw.requestId,
  };
}

/**
 * Fetches `{ data: T, meta }`: a single object with pagination metadata, such as
 * GET …/customers/{id}/khata (`{ account, entries }` + meta for the entries).
 */
export async function apiRequestWithMeta<S extends z.ZodType>(
  path: string,
  schema: S,
  options: ApiRequestOptions = {},
): Promise<ApiResponse<z.output<S>> & { meta: PageMeta }> {
  const raw = await send(path, options);
  const parsed = dataEnvelopeSchema(schema).extend({ meta: pageMetaSchema }).safeParse(raw.body);
  if (!parsed.success) throw invalidResponse(raw, parsed.error);
  const body = parsed.data as { data: z.output<S>; meta: PageMeta };
  return {
    data: body.data,
    meta: body.meta,
    status: raw.status,
    requestId: raw.requestId,
  };
}

/**
 * Fetches binary content (for example the shop's payment QR image) with the same
 * headers, auth refresh and error normalisation as JSON calls. Errors still
 * arrive as the JSON error envelope.
 */
export async function apiRequestBlob(path: string, options: ApiRequestOptions = {}): Promise<Blob> {
  const raw = await send(path, { ...options, responseType: "blob" });
  if (!isBlob(raw.body)) throw invalidResponse(raw);
  return raw.body;
}

export interface ApiFile {
  blob: Blob;
  /** From `Content-Disposition`, or null when the server sent none. */
  filename: string | null;
}

/**
 * Fetches a download (for example a report as CSV, `?format=csv`) through the
 * same authenticated path as JSON calls: Bearer header, a single refresh and
 * retry on 401, and error normalisation. The token never goes into a URL. The
 * suggested filename is read from `Content-Disposition`.
 */
export async function apiRequestFile(
  path: string,
  options: ApiRequestOptions & { accept?: string } = {},
): Promise<ApiFile> {
  const raw = await send(path, { ...options, responseType: "blob" });
  if (!isBlob(raw.body)) throw invalidResponse(raw);
  return {
    blob: raw.body,
    filename: filenameFromContentDisposition(raw.headers?.get("Content-Disposition") ?? null),
  };
}

/**
 * The filename in a `Content-Disposition` header. Prefers the RFC 5987
 * `filename*=UTF-8''…` form, then `filename="…"`. Any path is stripped, so the
 * result is a bare file name. Returns null when there is none.
 */
export function filenameFromContentDisposition(header: string | null): string | null {
  if (!header) return null;
  let name: string | null = null;
  const extended = /filename\*\s*=\s*(?:[\w-]+)?'[^']*'([^;]+)/i.exec(header);
  if (extended?.[1]) {
    try {
      name = decodeURIComponent(extended[1].trim().replace(/^"|"$/g, ""));
    } catch {
      name = null;
    }
  }
  if (!name) {
    const plain = /filename\s*=\s*(?:"((?:\\.|[^"\\])*)"|([^;]+))/i.exec(header);
    name = plain?.[1]?.replace(/\\(.)/g, "$1") ?? plain?.[2]?.trim() ?? null;
  }
  const bare = name?.split(/[\\/]/).pop()?.trim() ?? "";
  return bare && bare !== "." && bare !== ".." ? bare : null;
}

/** Duck-typed: test environments can have two Blob implementations. */
function isBlob(value: unknown): value is Blob {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as Blob).arrayBuffer === "function" &&
    typeof (value as Blob).type === "string"
  );
}

export function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  if (!path.startsWith("/")) {
    throw new TypeError(`API paths must start with "/": received "${path}"`);
  }
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== null && value !== undefined) params.append(key, String(value));
  }
  const search = params.toString();
  return `${API_BASE_PATH}${path}${search ? `?${search}` : ""}`;
}

async function send(path: string, options: SendOptions, isRetry = false): Promise<RawResponse> {
  const requestId = createRequestId();
  const headers = new Headers(options.headers);
  headers.set(
    "Accept",
    options.responseType === "blob"
      ? (options.accept ?? "image/*, application/json;q=0.9")
      : "application/json",
  );
  headers.set("X-Request-ID", requestId);
  headers.set("X-Client", CLIENT_HEADER_VALUE);
  if (options.body !== undefined) headers.set("Content-Type", "application/json");
  if (options.idempotencyKey) headers.set("Idempotency-Key", options.idempotencyKey);
  const token = getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const timeout = withTimeout(options.signal, options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  try {
    let response: Response;
    try {
      response = await fetch(buildUrl(path, options.query), {
        method: options.method ?? "GET",
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: timeout.signal,
        credentials: "same-origin",
        cache: "no-store",
      });
    } catch (error) {
      throw toTransportError(error, options.signal, timeout.timedOut(), requestId);
    }

    const responseRequestId = response.headers.get("X-Request-ID") ?? requestId;

    let body: unknown;
    try {
      body = await readBody(response, options.responseType === "blob" && response.ok);
    } catch (error) {
      throw toTransportError(error, options.signal, timeout.timedOut(), responseRequestId);
    }
    const raw: RawResponse = {
      status: response.status,
      requestId: responseRequestId,
      body,
      retryAfterSeconds: parseRetryAfter(response.headers.get("Retry-After")),
      headers: response.headers,
    };

    if (
      response.status === 401 &&
      !isRetry &&
      !options.skipAuthRefresh &&
      isSessionError(body) &&
      canRefresh() &&
      (await refreshAccessToken())
    ) {
      return await send(path, options, true);
    }

    if (response.ok || options.acceptStatuses?.includes(response.status)) {
      if (body === NOT_JSON) throw invalidResponse(raw);
      return raw;
    }
    throw toApiError(raw);
  } finally {
    timeout.clear();
  }
}

/** A failure before a complete response arrived. Caller aborts are re-thrown unchanged. */
function toTransportError(
  error: unknown,
  callerSignal: AbortSignal | undefined,
  timedOut: boolean,
  requestId: string,
): unknown {
  if (callerSignal?.aborted) return error;
  return new ApiError({
    status: 0,
    code: timedOut ? "timeout" : "network_error",
    message: timedOut ? FALLBACK_MESSAGES.timeout : FALLBACK_MESSAGES.network_error,
    requestId,
    cause: error,
  });
}

async function readBody(response: Response, asBlob = false): Promise<unknown> {
  if (response.status === 204) return undefined;
  if (asBlob) return await response.blob();
  const text = await response.text();
  if (text.trim() === "") return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return NOT_JSON;
  }
}

function toApiError(raw: RawResponse): ApiError {
  const envelope = errorEnvelopeSchema.safeParse(raw.body);
  if (envelope.success) {
    const { code, message, details, requestId } = envelope.data.error;
    return new ApiError({
      status: raw.status,
      code,
      message,
      details,
      requestId: requestId ?? raw.requestId,
      retryAfterSeconds: raw.retryAfterSeconds,
    });
  }
  // Not the backend's envelope: typically the proxy could not reach the API.
  const code = fallbackCodeForStatus(raw.status);
  return new ApiError({
    status: raw.status,
    code,
    message:
      code === "service_unavailable"
        ? FALLBACK_MESSAGES.service_unavailable
        : FALLBACK_MESSAGES.default,
    requestId: raw.requestId,
    retryAfterSeconds: raw.retryAfterSeconds,
  });
}

function invalidResponse(raw: RawResponse, cause?: unknown): ApiError {
  return new ApiError({
    status: raw.status,
    code: "invalid_response",
    message: FALLBACK_MESSAGES.invalid_response,
    requestId: raw.requestId,
    cause,
  });
}

/**
 * Combines the caller's signal with a timeout. Written by hand rather than with
 * `AbortSignal.any`/`AbortSignal.timeout`, which older Safari versions on shop
 * tablets lack.
 */
function withTimeout(callerSignal: AbortSignal | undefined, timeoutMs: number) {
  const controller = new AbortController();
  let timedOut = false;
  const onCallerAbort = () => controller.abort(callerSignal?.reason);
  if (callerSignal?.aborted) onCallerAbort();
  else callerSignal?.addEventListener("abort", onCallerAbort, { once: true });
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort(new DOMException("Request timed out", "TimeoutError"));
  }, timeoutMs);
  return {
    signal: controller.signal,
    timedOut: () => timedOut,
    clear: () => {
      clearTimeout(timer);
      callerSignal?.removeEventListener("abort", onCallerAbort);
    },
  };
}
