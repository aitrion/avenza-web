import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import { shopScopeKey } from "@/features/shops/keys";

import * as api from "./api";
import type { MovementListParams } from "./schemas";

/** Everything under ["shops", shopId, "inventory"] is refetched after any product or stock write. */
export const inventoryKeys = {
  all: (shopId: string) => [...shopScopeKey(shopId), "inventory"] as const,
  summary: (shopId: string) => [...inventoryKeys.all(shopId), "summary"] as const,
  lowStock: (shopId: string, limit: number) =>
    [...inventoryKeys.all(shopId), "low-stock", { limit }] as const,
  movements: (shopId: string, params: MovementListParams) =>
    [...inventoryKeys.all(shopId), "movements", params] as const,
};

export const inventoryQueries = {
  summary: (shopId: string) =>
    queryOptions({
      queryKey: inventoryKeys.summary(shopId),
      queryFn: ({ signal }) => api.getInventorySummary(shopId, signal),
    }),
  lowStock: (shopId: string, limit = 8) =>
    queryOptions({
      queryKey: inventoryKeys.lowStock(shopId, limit),
      queryFn: ({ signal }) => api.getLowStock(shopId, limit, signal),
    }),
  movements: (shopId: string, params: MovementListParams) =>
    queryOptions({
      queryKey: inventoryKeys.movements(shopId, params),
      queryFn: ({ signal }) => api.listStockMovements(shopId, params, signal),
      placeholderData: keepPreviousData,
    }),
};
