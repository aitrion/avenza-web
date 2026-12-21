import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import { shopScopeKey } from "@/features/shops/keys";

import * as api from "./api";
import type { KhataListParams } from "./schemas";

export const khataKeys = {
  all: (shopId: string) => [...shopScopeKey(shopId), "khata"] as const,
  lists: (shopId: string) => [...khataKeys.all(shopId), "list"] as const,
  list: (shopId: string, params: KhataListParams) => [...khataKeys.lists(shopId), params] as const,
  summary: (shopId: string) => [...khataKeys.all(shopId), "summary"] as const,
  customer: (shopId: string, customerId: string, page: { page: number; pageSize: number }) =>
    [...khataKeys.all(shopId), "customer", customerId, page] as const,
};

export const khataQueries = {
  list: (shopId: string, params: KhataListParams) =>
    queryOptions({
      queryKey: khataKeys.list(shopId, params),
      queryFn: ({ signal }) => api.listKhataAccounts(shopId, params, signal),
      placeholderData: keepPreviousData,
    }),
  summary: (shopId: string) =>
    queryOptions({
      queryKey: khataKeys.summary(shopId),
      queryFn: ({ signal }) => api.getKhataSummary(shopId, signal),
    }),
  customer: (shopId: string, customerId: string, page: { page: number; pageSize: number }) =>
    queryOptions({
      queryKey: khataKeys.customer(shopId, customerId, page),
      queryFn: ({ signal }) => api.getCustomerKhata(shopId, customerId, page, signal),
      placeholderData: keepPreviousData,
    }),
};
