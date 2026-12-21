import { queryOptions } from "@tanstack/react-query";

import { getInvitation, getMe, getMemberships } from "./api";

/**
 * Query keys. The signed-in user's data sits under ["me", …] and is cleared on
 * sign-out with the rest of the cache. Invitation previews are public data under
 * ["auth", …].
 */
export const authKeys = {
  me: () => ["me", "profile"] as const,
  memberships: () => ["me", "memberships"] as const,
  invitation: (token: string) => ["auth", "invitation", token] as const,
};

export const authQueries = {
  me: () =>
    queryOptions({
      queryKey: authKeys.me(),
      queryFn: ({ signal }) => getMe(signal),
      staleTime: 5 * 60_000,
    }),
  memberships: () =>
    queryOptions({
      queryKey: authKeys.memberships(),
      queryFn: ({ signal }) => getMemberships(signal),
      staleTime: 60_000,
    }),
  invitation: (token: string) =>
    queryOptions({
      queryKey: authKeys.invitation(token),
      queryFn: ({ signal }) => getInvitation(token, signal),
      retry: false,
      staleTime: Infinity,
    }),
};
