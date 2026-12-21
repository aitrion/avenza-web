import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import { shopScopeKey } from "@/features/shops/keys";

import * as api from "./api";
import type { BillListQuery, CreateBillBody } from "./schemas";

export const billKeys = {
  all: (shopId: string) => [...shopScopeKey(shopId), "bills"] as const,
  lists: (shopId: string) => [...billKeys.all(shopId), "list"] as const,
  list: (shopId: string, query: BillListQuery) => [...billKeys.lists(shopId), query] as const,
  detail: (shopId: string, billId: string) => [...billKeys.all(shopId), "detail", billId] as const,
  preview: (shopId: string, body: CreateBillBody) =>
    [...billKeys.all(shopId), "preview", body] as const,
};

export const billQueries = {
  list: (shopId: string, query: BillListQuery) =>
    queryOptions({
      queryKey: billKeys.list(shopId, query),
      queryFn: ({ signal }) => api.listBills(shopId, query, signal),
      placeholderData: keepPreviousData,
    }),
  detail: (shopId: string, billId: string) =>
    queryOptions({
      queryKey: billKeys.detail(shopId, billId),
      queryFn: ({ signal }) => api.getBill(shopId, billId, signal),
    }),
  /**
   * The POS totals. The key is the draft body, so every change is a new query;
   * the previous request is aborted (its signal is passed to the client) when
   * the draft changes before it answers.
   */
  preview: (shopId: string, body: CreateBillBody) =>
    queryOptions({
      queryKey: billKeys.preview(shopId, body),
      queryFn: ({ signal }) => api.previewBill(shopId, body, signal),
      staleTime: 60_000,
      gcTime: 60_000,
      retry: false,
      placeholderData: keepPreviousData,
    }),
};
