import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import * as adminApi from "./api";
import type { CustomerListParams, PageParams, ShopListParams } from "./schemas";

/** Platform-admin data lives under ["admin", …] (docs/CONVENTIONS.md). */
export const adminKeys = {
  all: () => ["admin"] as const,
  dashboard: () => [...adminKeys.all(), "dashboard"] as const,
  shops: () => [...adminKeys.all(), "shops"] as const,
  shopList: (params: ShopListParams) => [...adminKeys.shops(), "list", params] as const,
  shop: (shopId: string) => [...adminKeys.shops(), "detail", shopId] as const,
  customers: () => [...adminKeys.all(), "customers"] as const,
  customerList: (params: CustomerListParams) => [...adminKeys.customers(), "list", params] as const,
  customer: (userId: string) => [...adminKeys.customers(), "detail", userId] as const,
  settings: () => [...adminKeys.all(), "settings"] as const,
  auditLogs: (params: PageParams) => [...adminKeys.all(), "audit-logs", params] as const,
};

export const adminQueries = {
  dashboard: () =>
    queryOptions({
      queryKey: adminKeys.dashboard(),
      queryFn: ({ signal }) => adminApi.getDashboard(signal),
    }),
  shopList: (params: ShopListParams) =>
    queryOptions({
      queryKey: adminKeys.shopList(params),
      queryFn: ({ signal }) => adminApi.listShops(params, signal),
      placeholderData: keepPreviousData,
    }),
  shop: (shopId: string) =>
    queryOptions({
      queryKey: adminKeys.shop(shopId),
      queryFn: ({ signal }) => adminApi.getShop(shopId, signal),
    }),
  customerList: (params: CustomerListParams) =>
    queryOptions({
      queryKey: adminKeys.customerList(params),
      queryFn: ({ signal }) => adminApi.listCustomers(params, signal),
      placeholderData: keepPreviousData,
    }),
  customer: (userId: string) =>
    queryOptions({
      queryKey: adminKeys.customer(userId),
      queryFn: ({ signal }) => adminApi.getCustomer(userId, signal),
    }),
  settings: () =>
    queryOptions({
      queryKey: adminKeys.settings(),
      queryFn: ({ signal }) => adminApi.getSettings(signal),
      staleTime: 5 * 60_000,
    }),
  auditLogs: (params: PageParams) =>
    queryOptions({
      queryKey: adminKeys.auditLogs(params),
      queryFn: ({ signal }) => adminApi.listAuditLogs(params, signal),
      placeholderData: keepPreviousData,
    }),
};
