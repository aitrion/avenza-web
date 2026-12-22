"use client";

import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import { shopScopeKey } from "@/features/shops/keys";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

import * as api from "./api";
import { myOrderKeys, orderQueries, shopOrderKeys } from "./queries";
import type { CreateOrderBody, Order, PaymentReferenceBody, ReasonBody } from "./schemas";

/* Customer. */

function storeMyOrder(queryClient: QueryClient, order: Order) {
  queryClient.setQueryData(myOrderKeys.detail(order.id), order);
  void queryClient.invalidateQueries({ queryKey: myOrderKeys.lists() });
}

export function useCreateOrderMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ body, idempotencyKey }: { body: CreateOrderBody; idempotencyKey: string }) =>
      api.createOrder(body, idempotencyKey),
    onSuccess: (order) => storeMyOrder(queryClient, order),
  });
}

export function usePaymentReferenceMutation(orderId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: PaymentReferenceBody) => api.addPaymentReference(orderId, body),
    onSuccess: (order) => storeMyOrder(queryClient, order),
  });
}

export function useCancelMyOrderMutation(orderId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ReasonBody) => api.cancelMyOrder(orderId, body),
    onSuccess: (order) => storeMyOrder(queryClient, order),
  });
}

/** How long the checkout must stay unchanged before asking for new totals. */
export const ORDER_PREVIEW_DEBOUNCE_MS = 300;

/**
 * The server's totals for the checkout (POST /orders/preview), debounced like
 * the POS preview. `isCurrent` is true only when the totals match the body
 * exactly as it is now; only then can the order be placed.
 */
export function useOrderPreview(
  body: CreateOrderBody,
  enabled: boolean,
  delayMs: number = ORDER_PREVIEW_DEBOUNCE_MS,
) {
  const json = JSON.stringify(body);
  const debouncedJson = useDebouncedValue(json, delayMs);
  const debouncedBody = useMemo(
    () => JSON.parse(debouncedJson) as CreateOrderBody,
    [debouncedJson],
  );
  const query = useQuery({
    ...orderQueries.preview(debouncedBody),
    enabled: enabled && debouncedJson === json,
  });
  const isCurrent =
    enabled &&
    debouncedJson === json &&
    query.isSuccess &&
    !query.isPlaceholderData &&
    !query.isFetching;
  const error = enabled && query.isError && debouncedJson === json ? query.error : null;
  return {
    data: enabled ? query.data : undefined,
    error,
    isCurrent,
    isUpdating: enabled && !isCurrent && !error,
    refetch: query.refetch,
  };
}

/* Shop. */

/**
 * An order write changes the queue, the dashboard order card and reserved
 * stock; completing it also creates a bill (bills, khata, customers, reports).
 */
export function storeShopOrder(
  queryClient: QueryClient,
  shopId: string,
  order: Order,
  completed: boolean,
) {
  queryClient.setQueryData(shopOrderKeys.detail(shopId, order.id), order);
  const scope = shopScopeKey(shopId);
  const parts = completed
    ? (["dashboard", "inventory", "products", "bills", "khata", "customers", "reports"] as const)
    : (["dashboard", "inventory", "products"] as const);
  for (const part of parts) void queryClient.invalidateQueries({ queryKey: [...scope, part] });
  void queryClient.invalidateQueries({ queryKey: shopOrderKeys.lists(shopId) });
}

export function useShopOrderMutation(shopId: string, orderId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (transition: api.ShopOrderTransition) =>
      api.transitionShopOrder(shopId, orderId, transition),
    onSuccess: (order, transition) =>
      storeShopOrder(queryClient, shopId, order, transition.action === "complete"),
  });
}
