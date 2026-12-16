import { queryOptions } from "@tanstack/react-query";

import { getHealth } from "./api";

export const healthKeys = {
  all: ["health"] as const,
  readiness: () => [...healthKeys.all, "readiness"] as const,
};

export const HEALTH_REFETCH_INTERVAL_MS = 30_000;

export const healthQueries = {
  readiness: () =>
    queryOptions({
      queryKey: healthKeys.readiness(),
      queryFn: ({ signal }) => getHealth(signal),
      // Status should reflect reality quickly; it is polled anyway.
      retry: false,
      staleTime: 0,
      refetchInterval: HEALTH_REFETCH_INTERVAL_MS,
    }),
};
