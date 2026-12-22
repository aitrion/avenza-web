import { z } from "zod";

import { normalisePhoneInput, PHONE_PATTERN } from "@/validations/common";

/*
 * API shapes from the M1 auth contract (avenza/V1_BUILD_SPEC.md). Objects strip
 * unknown keys, so fields the backend adds later never break parsing.
 */

export const platformRoleSchema = z.enum(["super_admin"]);
export type PlatformRole = z.infer<typeof platformRoleSchema>;

export const userStatusSchema = z.enum(["pending_verification", "active", "disabled"]);
export type UserStatus = z.infer<typeof userStatusSchema>;

export const userSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  email: z.string(),
  phone: z.string().nullable(),
  emailVerified: z.boolean(),
  platformRole: platformRoleSchema.nullable(),
  status: userStatusSchema,
  createdAt: z.string(),
  /** M6: the customer's PIN code for the marketplace. Additive, so a missing key reads as null. */
  savedPinCode: z
    .string()
    .nullish()
    .transform((value) => value ?? null),
});
export type User = z.infer<typeof userSchema>;

/**
 * The web app never receives or keeps a refresh token: it lives in the httpOnly
 * `avenza_rt` cookie. `refreshToken` (mobile only) is deliberately not in this
 * schema, so it would be stripped if it ever arrived.
 */
export const authSessionSchema = z.object({
  accessToken: z.string().min(1),
  expiresIn: z.number().int().positive(),
  user: userSchema,
});
export type AuthSession = z.infer<typeof authSessionSchema>;

export const shopRoleSchema = z.enum(["owner", "employee"]);
export type ShopRole = z.infer<typeof shopRoleSchema>;

export const membershipSchema = z.object({
  shopId: z.string().min(1),
  shopName: z.string(),
  role: shopRoleSchema,
  permissions: z.array(z.string()),
  shopStatus: z.enum(["active", "suspended", "pending_setup"]),
  shopValid: z.boolean(),
});
export type Membership = z.infer<typeof membershipSchema>;
export const membershipListSchema = z.array(membershipSchema);

export const registerResultSchema = z.object({ otpSent: z.boolean() });

export const invitationPreviewSchema = z.object({
  email: z.string(),
  shopName: z.string(),
  role: shopRoleSchema,
  userExists: z.boolean(),
});
export type InvitationPreview = z.infer<typeof invitationPreviewSchema>;

export type OtpPurpose = "verify_email" | "reset_password";

/* -------------------------------------------------------------------------- */
/* Form schemas (client validation is for usability; the backend validates). */
/* -------------------------------------------------------------------------- */

/** AUTH_DESIGN.md: 8–128 characters, no composition rules. */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

const emailField = z
  .string()
  .trim()
  .min(1, "Enter your email address.")
  .pipe(z.email("Enter a valid email address."));

const newPasswordField = z
  .string()
  .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`)
  .max(PASSWORD_MAX, `Use at most ${PASSWORD_MAX} characters.`);

export { normalisePhoneInput, PHONE_PATTERN };

const phoneField = z
  .string()
  .trim()
  .min(1, "Enter your phone number.")
  .transform(normalisePhoneInput)
  .refine((value) => PHONE_PATTERN.test(value), "Enter a 10-digit mobile number or +91…");

const optionalPhoneField = z
  .string()
  .trim()
  .transform(normalisePhoneInput)
  .refine(
    (value) => value === "" || PHONE_PATTERN.test(value),
    "Enter a 10-digit mobile number or +91…",
  );

const otpField = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Enter the 6-digit code from the email.");

export const loginFormSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Enter your email or phone number.")
    .refine((value) => {
      if (value.includes("@")) return z.email().safeParse(value).success;
      return PHONE_PATTERN.test(normalisePhoneInput(value));
    }, "Enter a valid email or a 10-digit phone number."),
  password: z.string().min(1, "Enter your password."),
});
export type LoginFormValues = z.input<typeof loginFormSchema>;

/** The login body: phone identifiers lose their spaces and dashes. */
export function toLoginBody(values: z.output<typeof loginFormSchema>) {
  const identifier = values.identifier.includes("@")
    ? values.identifier
    : normalisePhoneInput(values.identifier);
  return { identifier, password: values.password };
}

export const registerFormSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your full name.").max(100, "Use at most 100 characters."),
    email: emailField,
    phone: phoneField,
    password: newPasswordField,
    confirmPassword: z.string().min(1, "Type the password again."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "The passwords don't match.",
  });
export type RegisterFormValues = z.input<typeof registerFormSchema>;

export const verifyEmailFormSchema = z.object({ email: emailField, code: otpField });
export type VerifyEmailFormValues = z.input<typeof verifyEmailFormSchema>;

export const forgotPasswordFormSchema = z.object({ email: emailField });
export type ForgotPasswordFormValues = z.input<typeof forgotPasswordFormSchema>;

export const resetPasswordFormSchema = z
  .object({
    email: emailField,
    code: otpField,
    newPassword: newPasswordField,
    confirmPassword: z.string().min(1, "Type the new password again."),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "The passwords don't match.",
  });
export type ResetPasswordFormValues = z.input<typeof resetPasswordFormSchema>;

export const changePasswordFormSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: newPasswordField,
    confirmPassword: z.string().min(1, "Type the new password again."),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "The passwords don't match.",
  })
  .refine((values) => values.newPassword !== values.currentPassword, {
    path: ["newPassword"],
    message: "Choose a password different from your current one.",
  });
export type ChangePasswordFormValues = z.input<typeof changePasswordFormSchema>;

export const acceptInvitationFormSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your full name.").max(100, "Use at most 100 characters."),
    phone: optionalPhoneField,
    password: newPasswordField,
    confirmPassword: z.string().min(1, "Type the password again."),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "The passwords don't match.",
  });
export type AcceptInvitationFormValues = z.input<typeof acceptInvitationFormSchema>;

/**
 * M1 contract amendment: accepting an invitation for an email that already has
 * an account needs that account's password (unless the caller is signed in as it).
 */
export const acceptExistingInvitationFormSchema = z.object({
  password: z.string().min(1, "Enter your password."),
});
export type AcceptExistingInvitationFormValues = z.input<typeof acceptExistingInvitationFormSchema>;

export const profileFormSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name.").max(100, "Use at most 100 characters."),
  phone: optionalPhoneField,
  /** M6: shown on the customer profile only; `""` clears it. */
  savedPinCode: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || /^[1-9]\d{5}$/.test(value),
      "Enter a valid 6-digit PIN code.",
    ),
});
export type ProfileFormValues = z.input<typeof profileFormSchema>;
