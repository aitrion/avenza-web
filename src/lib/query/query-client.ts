import { QueryClient } from "@tanstack/react-query";

import { isApiError } from "@/lib/api";

/**
 * Query-key convention (details in docs/CONVENTIONS.md). Every key starts with
 * its scope so a whole scope can be invalidated or removed at once:
 *   ['shops', shopId, entity, ...]  shop-scoped data (remove on shop switch or lost access)
 *   ['me', ...]                     the signed-in user's own data
 *   ['marketplace', ...]            public marketplace data
 *   ['admin', ...]                  platform-admin data
 *   ['health', ...]                 API status
 * Logout clears the whole cache.
 */

export const MAX_QUERY_RETRIES = 2;

/**
 * Retry only failures that a retry can fix: no response (network, timeout),
 * rate limiting and 5xx. Never retry 4xx (the request itself is wrong or not
 * allowed), schema mismatches, or non-API errors (bugs).
 */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_QUERY_RETRIES || !isApiError(error)) return false;
  if (error.code === "network_error" || error.code === "timeout") return true;
  return error.status === 429 || error.status >= 500;
}

export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: shouldRetryQuery,
      },
      mutations: {
        // Writes are never retried automatically: bills and orders retry only
        // through an explicit action that reuses the same Idempotency-Key.
        retry: false,
      },
    },
  });
}
