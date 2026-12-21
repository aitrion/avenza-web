import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import { shopScopeKey } from "@/features/shops/keys";

import * as api from "./api";
import type { CustomerListParams } from "./schemas";

export const customerKeys = {
  all: (shopId: string) => [...shopScopeKey(shopId), "customers"] as const,
  lists: (shopId: string) => [...customerKeys.all(shopId), "list"] as const,
  list: (shopId: string, params: CustomerListParams) =>
    [...customerKeys.lists(shopId), params] as const,
  detail: (shopId: string, customerId: string) =>
    [...customerKeys.all(shopId), "detail", customerId] as const,
  lookup: (shopId: string, phone: string) =>
    [...customerKeys.all(shopId), "lookup", phone] as const,
  bills: (shopId: string, customerId: string, page: { page: number; pageSize: number }) =>
    [...customerKeys.all(shopId), "bills", customerId, page] as const,
};

export const customerQueries = {
  list: (shopId: string, params: CustomerListParams) =>
    queryOptions({
      queryKey: customerKeys.list(shopId, params),
      queryFn: ({ signal }) => api.listCustomers(shopId, params, signal),
      placeholderData: keepPreviousData,
    }),
  detail: (shopId: string, customerId: string) =>
    queryOptions({
      queryKey: customerKeys.detail(shopId, customerId),
      queryFn: ({ signal }) => api.getCustomer(shopId, customerId, signal),
    }),
  lookup: (shopId: string, phone: string) =>
    queryOptions({
      queryKey: customerKeys.lookup(shopId, phone),
      queryFn: ({ signal }) => api.lookupCustomer(shopId, phone, signal),
      staleTime: 0,
      retry: false,
    }),
  bills: (shopId: string, customerId: string, page: { page: number; pageSize: number }) =>
    queryOptions({
      queryKey: customerKeys.bills(shopId, customerId, page),
      queryFn: ({ signal }) => api.listCustomerBills(shopId, customerId, page, signal),
      placeholderData: keepPreviousData,
    }),
};
