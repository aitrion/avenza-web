import { FALLBACK_MESSAGES, isApiError } from "./errors";

/**
 * Friendly copy for API errors outside the auth flow. Screens branch on `code`
 * (never on the server message), pass context-specific overrides, and fall back
 * to the server's user-safe message, then to a generic line.
 */

export interface ApiErrorInfo {
  code: string;
  message: string;
  /** Shown as "Reference" so support can trace the request. */
  requestId?: string;
}

/** Shop-scoped requests fail with these when the shop is suspended or outside its validity (D8). */
export const SHOP_ACCESS_ERROR_CODES = ["shop_inactive", "shop_expired"] as const;

export function isShopAccessError(error: unknown): boolean {
  return isApiError(error) && (SHOP_ACCESS_ERROR_CODES as readonly string[]).includes(error.code);
}

const DEFAULT_MESSAGES: Record<string, string> = {
  forbidden: "You don't have permission to do this. Ask your shop owner or administrator.",
  not_found: "We couldn't find that. It may have been removed.",
  conflict: "This changed since you opened it. Refresh and try again.",
  invalid_state_transition:
    "That change isn't possible in the current state. Refresh and try again.",
  shop_inactive: "This shop is suspended. Contact the AVENZA team to restore access.",
  shop_expired: "This shop's validity period has ended. Contact the AVENZA team to renew it.",
  email_taken: "That email is already used.",
  phone_taken: "That phone number is already used by another account.",
  sku_taken: "Another product in this shop already uses this SKU.",
  barcode_taken: "Another product in this shop already uses this barcode.",
  insufficient_stock: "There isn't enough stock for this change. Refresh to see the latest stock.",
  customer_required_for_due:
    "A bill with an amount due needs a saved customer, so the due can go to their khata. Select or add the customer, or take the full amount.",
  idempotency_key_reused:
    "This bill was changed after an earlier save attempt. Check the bill and save again.",
  amount_exceeds_balance: "The payment is more than the customer's khata balance.",
  network_error: FALLBACK_MESSAGES.network_error,
  timeout: FALLBACK_MESSAGES.timeout,
  service_unavailable: FALLBACK_MESSAGES.service_unavailable,
  internal_error: FALLBACK_MESSAGES.service_unavailable,
  invalid_response: FALLBACK_MESSAGES.invalid_response,
};

export function describeApiError(
  error: unknown,
  overrides: Partial<Record<string, string>> = {},
): ApiErrorInfo {
  if (!isApiError(error)) return { code: "unknown", message: FALLBACK_MESSAGES.default };
  const base = { code: error.code, ...(error.requestId ? { requestId: error.requestId } : {}) };

  if (error.code === "rate_limited") {
    const wait = error.retryAfterSeconds;
    return {
      ...base,
      message:
        wait !== undefined && wait > 0
          ? `Too many requests. Please wait ${wait} seconds and try again.`
          : "Too many requests. Please wait a moment and try again.",
    };
  }
  if (error.code === "validation_failed" && !overrides.validation_failed) {
    return {
      ...base,
      message: error.fieldErrors.length
        ? "Some details need fixing. Check the highlighted fields."
        : error.message || FALLBACK_MESSAGES.default,
    };
  }
  const message =
    overrides[error.code] ??
    DEFAULT_MESSAGES[error.code] ??
    (error.message || FALLBACK_MESSAGES.default);
  return { ...base, message };
}
