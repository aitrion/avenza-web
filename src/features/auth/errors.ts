import { FALLBACK_MESSAGES, isApiError } from "@/lib/api";

/**
 * Friendly messages for the auth error codes in the M1 contract. Forms branch on
 * `code` (never on the server message) and show these; unknown codes fall back to
 * the server's user-safe message, then to a generic line.
 */

export type AuthErrorContext =
  | "login"
  | "register"
  | "verify"
  | "resend"
  | "forgot"
  | "reset"
  | "change-password"
  | "invitation"
  | "accept-invitation";

export interface AuthErrorInfo {
  code: string;
  message: string;
  /** Seconds to wait (rate_limited, otp_resend_cooldown), when the server said. */
  retryAfterSeconds?: number;
  /** Shown as "Reference" so support can trace the request. */
  requestId?: string;
}

/** "45 seconds", "1 minute", "3 minutes". */
export function formatWait(seconds: number): string {
  if (seconds < 60) return `${seconds} second${seconds === 1 ? "" : "s"}`;
  const minutes = Math.ceil(seconds / 60);
  return `${minutes} minute${minutes === 1 ? "" : "s"}`;
}

const STATIC_MESSAGES: Record<string, string> = {
  email_not_verified:
    "Your email isn't verified yet. Verify it with the 6-digit code we email you, then sign in.",
  account_disabled:
    "This account has been disabled. Contact the AVENZA team or your shop owner for help.",
  otp_invalid: "That code isn't right. Check the latest email and try again.",
  otp_expired: "That code has expired. Request a new one and try again.",
  otp_attempts_exceeded: "Too many wrong attempts for this code. Request a new code to continue.",
  invitation_expired:
    "This invitation has expired. Ask the person who invited you to send a new one.",
  phone_taken: "That phone number is already used by another account.",
  network_error: FALLBACK_MESSAGES.network_error,
  timeout: FALLBACK_MESSAGES.timeout,
  service_unavailable: FALLBACK_MESSAGES.service_unavailable,
  internal_error: FALLBACK_MESSAGES.service_unavailable,
};

const CONTEXT_MESSAGES: Partial<Record<AuthErrorContext, Record<string, string>>> = {
  login: {
    invalid_credentials: "The email/phone number or password is incorrect.",
  },
  "change-password": {
    invalid_credentials: "Your current password is incorrect.",
  },
  invitation: {
    not_found:
      "This invitation link isn't valid. Check that you opened the full link from the email.",
  },
  "accept-invitation": {
    not_found: "This invitation link isn't valid any more. It may have been used already.",
    invalid_credentials: "That password is incorrect. Use the password of your AVENZA account.",
  },
};

export function getAuthError(error: unknown, context: AuthErrorContext): AuthErrorInfo {
  if (!isApiError(error)) {
    return { code: "unknown", message: FALLBACK_MESSAGES.default };
  }
  const base = {
    code: error.code,
    ...(error.requestId ? { requestId: error.requestId } : {}),
  };
  const wait = error.retryAfterSeconds;

  if (error.code === "rate_limited") {
    return {
      ...base,
      message:
        wait !== undefined && wait > 0
          ? `Too many attempts. Please wait ${formatWait(wait)} and try again.`
          : "Too many attempts. Please wait a few minutes and try again.",
      ...(wait !== undefined ? { retryAfterSeconds: wait } : {}),
    };
  }
  if (error.code === "otp_resend_cooldown") {
    return {
      ...base,
      message:
        wait !== undefined && wait > 0
          ? `A code was sent recently. You can ask for a new one in ${formatWait(wait)}.`
          : "A code was sent recently. Wait a minute before asking for a new one.",
      ...(wait !== undefined ? { retryAfterSeconds: wait } : {}),
    };
  }
  if (error.code === "validation_failed") {
    return {
      ...base,
      message: error.fieldErrors.length
        ? "Some details need fixing. Check the highlighted fields."
        : error.message || FALLBACK_MESSAGES.default,
    };
  }

  const message =
    CONTEXT_MESSAGES[context]?.[error.code] ??
    STATIC_MESSAGES[error.code] ??
    (error.message || FALLBACK_MESSAGES.default);
  return { ...base, message };
}
