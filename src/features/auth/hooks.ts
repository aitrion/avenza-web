"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback } from "react";

import { hardNavigate } from "@/lib/navigation/hard-navigate";

import * as authApi from "./api";
import { authKeys, authQueries } from "./queries";
import { getPostLoginPath } from "./routing";
import type { AuthSession, Membership } from "./schemas";
import { startSession, signOut } from "./session";
import { useSessionStatus } from "./session-store";

/** The signed-in user (GET /me). Seeded from every AuthSession; idle while signed out. */
export function useMe() {
  const status = useSessionStatus();
  return useQuery({ ...authQueries.me(), enabled: status === "authenticated" });
}

/** The signed-in user's shops (GET /me/memberships). Idle while signed out. */
export function useMemberships(options: { enabled?: boolean } = {}) {
  const status = useSessionStatus();
  return useQuery({
    ...authQueries.memberships(),
    enabled: status === "authenticated" && (options.enabled ?? true),
  });
}

/**
 * Finishes any sign-in (login, verify-email, accept-invitation): stores the
 * session in memory, seeds the `me` query, loads memberships and navigates to the
 * post-login page. Resolves with the path it navigated to.
 */
export function useCompleteSignIn() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useCallback(
    async (session: AuthSession, from?: string | null): Promise<string> => {
      startSession(session);
      queryClient.setQueryData(authKeys.me(), session.user);
      let memberships: Membership[] | null = null;
      try {
        memberships = await queryClient.fetchQuery(authQueries.memberships());
      } catch {
        // Routing still works without them: super admins and customers are unaffected,
        // and the business area loads memberships again behind its own error state.
        memberships = null;
      }
      const path = getPostLoginPath({ user: session.user, memberships, from });
      router.replace(path);
      return path;
    },
    [queryClient, router],
  );
}

export function useLoginMutation() {
  return useMutation({ mutationFn: authApi.login });
}

export function useRegisterMutation() {
  return useMutation({ mutationFn: authApi.register });
}

export function useVerifyEmailMutation() {
  return useMutation({ mutationFn: authApi.verifyEmail });
}

export function useResendOtpMutation() {
  return useMutation({ mutationFn: authApi.resendOtp });
}

export function useForgotPasswordMutation() {
  return useMutation({ mutationFn: authApi.forgotPassword });
}

export function useResetPasswordMutation() {
  return useMutation({ mutationFn: authApi.resetPassword });
}

export function useChangePasswordMutation() {
  return useMutation({ mutationFn: authApi.changePassword });
}

/** PATCH /me: the answer replaces the cached user, so greetings and menus update at once. */
export function useUpdateMeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.updateMe,
    onSuccess: (user) => queryClient.setQueryData(authKeys.me(), user),
  });
}

export function useAcceptInvitationMutation() {
  return useMutation({ mutationFn: authApi.acceptInvitation });
}

/**
 * Signs out (this device, or `everywhere`) and reloads at `redirectTo` (the home
 * page by default). The full reload drops the in-memory token and every cached
 * query, and stops Back from showing a signed-in screen.
 */
export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (options: { everywhere?: boolean; redirectTo?: "/" | "/login" } = {}) =>
      signOut({ everywhere: options.everywhere ?? false }),
    onSettled: (_data, _error, options) => {
      queryClient.clear();
      hardNavigate(options?.redirectTo ?? "/");
    },
  });
}
