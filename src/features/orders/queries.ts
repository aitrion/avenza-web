import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import { shopScopeKey } from "@/features/shops/keys";

import * as api from "./api";
import {
  isActiveOrder,
  type CreateOrderBody,
  type MyOrderListParams,
  type Order,
  type ShopOrderListParams,
} from "./schemas";

/** How often open orders are refetched while their page is open. */
export const ORDER_POLL_MS = 30_000;

/** The customer's own orders live under ["me", …]; the shop queue under ["shops", shopId, …]. */
export const myOrderKeys = {
  all: () => ["me", "orders"] as const,
  lists: () => [...myOrderKeys.all(), "list"] as const,
  list: (params: MyOrderListParams) => [...myOrderKeys.lists(), params] as const,
  detail: (orderId: string) => [...myOrderKeys.all(), "detail", orderId] as const,
  preview: (body: CreateOrderBody) => ["me", "order-preview", body] as const,
};

export const shopOrderKeys = {
  all: (shopId: string) => [...shopScopeKey(shopId), "orders"] as const,
  lists: (shopId: string) => [...shopOrderKeys.all(shopId), "list"] as const,
  list: (shopId: string, params: ShopOrderListParams) =>
    [...shopOrderKeys.lists(shopId), params] as const,
  detail: (shopId: string, orderId: string) =>
    [...shopOrderKeys.all(shopId), "detail", orderId] as const,
};

export const orderQueries = {
  myList: (params: MyOrderListParams) =>
    queryOptions({
      queryKey: myOrderKeys.list(params),
      queryFn: ({ signal }) => api.listMyOrders(params, signal),
      placeholderData: keepPreviousData,
    }),
  /** Open orders refetch every 30 s (and on focus) so status changes show up. */
  myDetail: (orderId: string) =>
    queryOptions({
      queryKey: myOrderKeys.detail(orderId),
      queryFn: ({ signal }) => api.getMyOrder(orderId, signal),
      refetchInterval: (query) => {
        const order = query.state.data as Order | undefined;
        return order && !isActiveOrder(order) ? false : ORDER_POLL_MS;
      },
      refetchOnWindowFocus: true,
    }),
  /**
   * Checkout totals. The key is the body, so every change is a new query; the
   * stale request is aborted through its signal.
   */
  preview: (body: CreateOrderBody) =>
    queryOptions({
      queryKey: myOrderKeys.preview(body),
      queryFn: ({ signal }) => api.previewOrder(body, signal),
      staleTime: 30_000,
      gcTime: 60_000,
      retry: false,
      placeholderData: keepPreviousData,
    }),
  shopList: (shopId: string, params: ShopOrderListParams) =>
    queryOptions({
      queryKey: shopOrderKeys.list(shopId, params),
      queryFn: ({ signal }) => api.listShopOrders(shopId, params, signal),
      placeholderData: keepPreviousData,
      refetchInterval: ORDER_POLL_MS,
      refetchOnWindowFocus: true,
    }),
};
