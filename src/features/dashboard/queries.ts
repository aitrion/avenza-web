import { queryOptions } from "@tanstack/react-query";

import { shopScopeKey } from "@/features/shops/keys";

import * as api from "./api";

/** Refetched after bill and khata writes (see billing and khata hooks). */
export const dashboardKeys = {
  all: (shopId: string) => [...shopScopeKey(shopId), "dashboard"] as const,
  shop: (shopId: string) => [...dashboardKeys.all(shopId), "shop"] as const,
  me: (shopId: string) => [...dashboardKeys.all(shopId), "me"] as const,
};

export const dashboardQueries = {
  shop: (shopId: string) =>
    queryOptions({
      queryKey: dashboardKeys.shop(shopId),
      queryFn: ({ signal }) => api.getShopDashboard(shopId, signal),
    }),
  me: (shopId: string) =>
    queryOptions({
      queryKey: dashboardKeys.me(shopId),
      queryFn: ({ signal }) => api.getMyDashboard(shopId, signal),
    }),
};
