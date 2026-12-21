import { ApiError } from "@/lib/api";

import { formatWait, getAuthError } from "./errors";

function apiError(code: string, extra: Partial<ConstructorParameters<typeof ApiError>[0]> = {}) {
  return new ApiError({
    status: 400,
    code,
    message: "Server message.",
    requestId: "req-9",
    ...extra,
  });
}

describe("getAuthError", () => {
  it("maps invalid_credentials per context", () => {
    expect(getAuthError(apiError("invalid_credentials"), "login").message).toBe(
      "The email/phone number or password is incorrect.",
    );
    expect(getAuthError(apiError("invalid_credentials"), "change-password").message).toBe(
      "Your current password is incorrect.",
    );
  });

  it("uses Retry-After for rate_limited", () => {
    const info = getAuthError(
      apiError("rate_limited", { status: 429, retryAfterSeconds: 90 }),
      "login",
    );
    expect(info).toMatchObject({
      code: "rate_limited",
      retryAfterSeconds: 90,
      message: "Too many attempts. Please wait 2 minutes and try again.",
    });
  });

  it("has a fallback for rate_limited without Retry-After", () => {
    const info = getAuthError(apiError("rate_limited", { status: 429 }), "login");
    expect(info.message).toBe("Too many attempts. Please wait a few minutes and try again.");
    expect(info.retryAfterSeconds).toBeUndefined();
  });

  it("explains the OTP resend cooldown", () => {
    const info = getAuthError(
      apiError("otp_resend_cooldown", { status: 429, retryAfterSeconds: 42 }),
      "resend",
    );
    expect(info.message).toBe("A code was sent recently. You can ask for a new one in 42 seconds.");
    expect(info.retryAfterSeconds).toBe(42);
  });

  it.each([
    ["email_not_verified", "Your email isn't verified yet."],
    ["account_disabled", "This account has been disabled."],
    ["otp_invalid", "That code isn't right."],
    ["otp_expired", "That code has expired."],
    ["otp_attempts_exceeded", "Too many wrong attempts"],
    ["invitation_expired", "This invitation has expired."],
    ["phone_taken", "That phone number is already used"],
  ])("has a friendly message for %s", (code, start) => {
    expect(getAuthError(apiError(code), "verify").message).toMatch(new RegExp(`^${start}`));
  });

  it("points at the fields for validation_failed with field details", () => {
    const error = apiError("validation_failed", {
      details: [{ field: "email", rule: "taken", message: "Email is taken." }],
    });
    expect(getAuthError(error, "register").message).toBe(
      "Some details need fixing. Check the highlighted fields.",
    );
  });

  it("falls back to the server message for unknown codes, and keeps the request ID", () => {
    expect(getAuthError(apiError("email_taken"), "register")).toEqual({
      code: "email_taken",
      message: "Server message.",
      requestId: "req-9",
    });
  });

  it("handles non-API errors", () => {
    expect(getAuthError(new Error("boom"), "login").code).toBe("unknown");
  });
});

describe("formatWait", () => {
  it.each([
    [1, "1 second"],
    [45, "45 seconds"],
    [60, "1 minute"],
    [61, "2 minutes"],
  ])("formats %i", (seconds, expected) => {
    expect(formatWait(seconds)).toBe(expected);
  });
});
