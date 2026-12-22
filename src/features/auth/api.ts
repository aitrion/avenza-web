import { z } from "zod";

import { apiRequest } from "@/lib/api";

import {
  authSessionSchema,
  invitationPreviewSchema,
  membershipListSchema,
  registerResultSchema,
  userSchema,
  type AuthSession,
  type InvitationPreview,
  type Membership,
  type OtpPurpose,
  type User,
} from "./schemas";

/*
 * The M1 auth endpoints (V1_BUILD_SPEC.md "M1 auth contract"). Public auth calls
 * pass `skipAuthRefresh`: a 401 from them is an answer, not an expired session.
 */

/** Required by POST /auth/refresh and /auth/logout on web (CSRF defence with SameSite). */
export const CSRF_HEADERS = { "X-Requested-With": "avenza-web" } as const;

/** Endpoints that answer 202/204, with or without a body. */
const noContent = z.unknown();

export async function login(body: { identifier: string; password: string }): Promise<AuthSession> {
  const response = await apiRequest("/auth/login", authSessionSchema, {
    method: "POST",
    body,
    skipAuthRefresh: true,
  });
  return response.data;
}

export async function register(body: {
  name: string;
  email: string;
  phone: string;
  password: string;
}): Promise<{ otpSent: boolean }> {
  const response = await apiRequest("/auth/register", registerResultSchema, {
    method: "POST",
    body,
    skipAuthRefresh: true,
  });
  return response.data;
}

export async function verifyEmail(body: { email: string; code: string }): Promise<AuthSession> {
  const response = await apiRequest("/auth/verify-email", authSessionSchema, {
    method: "POST",
    body,
    skipAuthRefresh: true,
  });
  return response.data;
}

export async function resendOtp(body: { email: string; purpose: OtpPurpose }): Promise<void> {
  await apiRequest("/auth/resend-otp", noContent, { method: "POST", body, skipAuthRefresh: true });
}

export async function forgotPassword(body: { email: string }): Promise<void> {
  await apiRequest("/auth/forgot-password", noContent, {
    method: "POST",
    body,
    skipAuthRefresh: true,
  });
}

export async function resetPassword(body: {
  email: string;
  code: string;
  newPassword: string;
}): Promise<void> {
  await apiRequest("/auth/reset-password", noContent, {
    method: "POST",
    body,
    skipAuthRefresh: true,
  });
}

/** Bearer. A 401 `invalid_credentials` (wrong current password) never triggers a refresh. */
export async function changePassword(body: {
  currentPassword: string;
  newPassword: string;
}): Promise<void> {
  await apiRequest("/auth/change-password", noContent, { method: "POST", body });
}

/** Rotates the refresh cookie and returns a new access token. */
export async function refresh(): Promise<AuthSession> {
  const response = await apiRequest("/auth/refresh", authSessionSchema, {
    method: "POST",
    headers: CSRF_HEADERS,
    skipAuthRefresh: true,
  });
  return response.data;
}

/** Revokes this session and clears the cookie. */
export async function logout(): Promise<void> {
  await apiRequest("/auth/logout", noContent, {
    method: "POST",
    headers: CSRF_HEADERS,
    skipAuthRefresh: true,
  });
}

/** Revokes every session of the signed-in user (Bearer). */
export async function logoutAll(): Promise<void> {
  await apiRequest("/auth/logout-all", noContent, { method: "POST" });
}

export async function getInvitation(
  token: string,
  signal?: AbortSignal,
): Promise<InvitationPreview> {
  const response = await apiRequest(
    `/auth/invitations/${encodeURIComponent(token)}`,
    invitationPreviewSchema,
    { signal, skipAuthRefresh: true },
  );
  return response.data;
}

export async function acceptInvitation(body: {
  token: string;
  name?: string;
  phone?: string;
  password?: string;
}): Promise<AuthSession> {
  const response = await apiRequest("/auth/invitations/accept", authSessionSchema, {
    method: "POST",
    body,
    skipAuthRefresh: true,
  });
  return response.data;
}

export async function getMe(signal?: AbortSignal): Promise<User> {
  const response = await apiRequest("/me", userSchema, { signal });
  return response.data;
}

export async function getMemberships(signal?: AbortSignal): Promise<Membership[]> {
  const response = await apiRequest("/me/memberships", membershipListSchema, { signal });
  return response.data;
}

export interface UpdateMeBody {
  name?: string;
  /** null removes the phone number. */
  phone?: string | null;
  /** M6: the marketplace PIN code; null clears it. */
  savedPinCode?: string | null;
}

/** PATCH /me. */
export async function updateMe(body: UpdateMeBody): Promise<User> {
  const response = await apiRequest("/me", userSchema, { method: "PATCH", body });
  return response.data;
}
