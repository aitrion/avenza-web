import { makeSession } from "@/test/auth-fixtures";

import {
  authSessionSchema,
  changePasswordFormSchema,
  loginFormSchema,
  registerFormSchema,
  resetPasswordFormSchema,
  toLoginBody,
  verifyEmailFormSchema,
} from "./schemas";

function messages(result: {
  success: boolean;
  error?: { issues: { path: PropertyKey[]; message: string }[] };
}) {
  return Object.fromEntries(
    (result.error?.issues ?? []).map((issue) => [issue.path.join("."), issue.message]),
  );
}

describe("authSessionSchema", () => {
  it("strips a refresh token if one ever arrives in the body", () => {
    const parsed = authSessionSchema.parse({ ...makeSession(), refreshToken: "secret" });
    expect(parsed).not.toHaveProperty("refreshToken");
  });

  it("requires an access token and a positive expiry", () => {
    expect(authSessionSchema.safeParse({ ...makeSession(), accessToken: "" }).success).toBe(false);
    expect(authSessionSchema.safeParse({ ...makeSession(), expiresIn: 0 }).success).toBe(false);
  });
});

describe("loginFormSchema", () => {
  it.each(["asha@example.com", "9876543210", "98765 43210", "+919876543210"])(
    "accepts %s",
    (identifier) => {
      expect(loginFormSchema.safeParse({ identifier, password: "x" }).success).toBe(true);
    },
  );

  it.each(["asha@", "12345", "5876543210"])("rejects %s", (identifier) => {
    expect(messages(loginFormSchema.safeParse({ identifier, password: "x" }))).toEqual({
      identifier: "Enter a valid email or a 10-digit phone number.",
    });
  });

  it("normalises phone identifiers in the request body", () => {
    expect(toLoginBody({ identifier: "98765-43210", password: "pw" })).toEqual({
      identifier: "9876543210",
      password: "pw",
    });
  });
});

describe("registerFormSchema", () => {
  const valid = {
    name: "Asha Verma",
    email: "asha@example.com",
    phone: "98765 43210",
    password: "long-enough",
    confirmPassword: "long-enough",
  };

  it("parses and normalises a valid registration", () => {
    expect(registerFormSchema.parse(valid)).toMatchObject({ phone: "9876543210" });
  });

  it("enforces password length 8 to 128 and matching confirmation", () => {
    expect(
      messages(
        registerFormSchema.safeParse({ ...valid, password: "short", confirmPassword: "short" }),
      ),
    ).toEqual({
      password: "Use at least 8 characters.",
    });
    const long = "a".repeat(129);
    expect(
      messages(registerFormSchema.safeParse({ ...valid, password: long, confirmPassword: long })),
    ).toEqual({
      password: "Use at most 128 characters.",
    });
    expect(
      messages(registerFormSchema.safeParse({ ...valid, confirmPassword: "different" })),
    ).toEqual({
      confirmPassword: "The passwords don't match.",
    });
  });
});

describe("OTP forms", () => {
  it("requires exactly six digits", () => {
    expect(verifyEmailFormSchema.safeParse({ email: "a@b.co", code: "123456" }).success).toBe(true);
    expect(messages(verifyEmailFormSchema.safeParse({ email: "a@b.co", code: "12345a" }))).toEqual({
      code: "Enter the 6-digit code from the email.",
    });
  });

  it("validates the reset-password form", () => {
    expect(
      resetPasswordFormSchema.safeParse({
        email: "a@b.co",
        code: "123456",
        newPassword: "new-password",
        confirmPassword: "new-password",
      }).success,
    ).toBe(true);
  });
});

describe("changePasswordFormSchema", () => {
  it("rejects reusing the current password", () => {
    expect(
      messages(
        changePasswordFormSchema.safeParse({
          currentPassword: "same-password",
          newPassword: "same-password",
          confirmPassword: "same-password",
        }),
      ),
    ).toEqual({ newPassword: "Choose a password different from your current one." });
  });
});
