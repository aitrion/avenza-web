"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { authKeys } from "@/features/auth/queries";
import { isShopAccessError } from "@/lib/api";

/** Don't refetch memberships more than once in this window. */
const MIN_INTERVAL_MS = 10_000;

/**
 * When any shop request fails with shop_inactive / shop_expired (the shop was
 * suspended or its validity ended since memberships were loaded), refetch the
 * memberships so the shell shows the inactive-shop banner and badge.
 */
export function useShopAccessWatcher(): void {
  const queryClient = useQueryClient();

  useEffect(() => {
    let last = 0;
    const onError = (error: unknown) => {
      if (!isShopAccessError(error)) return;
      const now = Date.now();
      if (now - last < MIN_INTERVAL_MS) return;
      last = now;
      void queryClient.invalidateQueries({ queryKey: authKeys.memberships() });
    };
    const unsubscribeQueries = queryClient.getQueryCache().subscribe((event) => {
      if (event.type === "updated" && event.action.type === "error") onError(event.action.error);
    });
    const unsubscribeMutations = queryClient.getMutationCache().subscribe((event) => {
      if (event.type === "updated" && event.action.type === "error") onError(event.action.error);
    });
    return () => {
      unsubscribeQueries();
      unsubscribeMutations();
    };
  }, [queryClient]);
}
