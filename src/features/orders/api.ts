import { apiRequest, apiRequestPage, apiRequestPageWithSummary } from "@/lib/api";

import {
  orderCountsSchema,
  orderPreviewSchema,
  orderSchema,
  type CompleteOrderBody,
  type ConfirmPaymentBody,
  type CreateOrderBody,
  type MyOrderListParams,
  type Order,
  type OrderPreview,
  type PaymentNotReceivedBody,
  type PaymentReferenceBody,
  type ReasonBody,
  type ShopOrderListParams,
} from "./schemas";

/* Online orders (M6). Customer endpoints need a signed-in, verified user. */

const enc = encodeURIComponent;
const myOrderPath = (orderId: string) => `/orders/${enc(orderId)}`;

/** Server prices, tax and totals for a cart. Nothing is saved or reserved. */
export async function previewOrder(
  body: CreateOrderBody,
  signal?: AbortSignal,
): Promise<OrderPreview> {
  return (await apiRequest("/orders/preview", orderPreviewSchema, { method: "POST", body, signal }))
    .data;
}

/**
 * Places the order (stock is reserved). `idempotencyKey` is one UUID per
 * logical attempt, reused on retry, so a timeout can't place it twice.
 */
export async function createOrder(body: CreateOrderBody, idempotencyKey: string): Promise<Order> {
  return (await apiRequest("/orders", orderSchema, { method: "POST", body, idempotencyKey })).data;
}

export function listMyOrders(params: MyOrderListParams, signal?: AbortSignal) {
  return apiRequestPage("/orders", orderSchema, {
    signal,
    query: {
      status: params.status === "all" ? undefined : params.status,
      page: params.page,
      pageSize: params.pageSize,
    },
  });
}

export async function getMyOrder(orderId: string, signal?: AbortSignal): Promise<Order> {
  return (await apiRequest(myOrderPath(orderId), orderSchema, { signal })).data;
}

/** Adds or updates the UPI/bank reference while the payment is not `paid`. */
export async function addPaymentReference(
  orderId: string,
  body: PaymentReferenceBody,
): Promise<Order> {
  return (
    await apiRequest(`${myOrderPath(orderId)}/payment-reference`, orderSchema, {
      method: "POST",
      body,
    })
  ).data;
}

/** Only while `placed`. */
export async function cancelMyOrder(orderId: string, body: ReasonBody): Promise<Order> {
  return (await apiRequest(`${myOrderPath(orderId)}/cancel`, orderSchema, { method: "POST", body }))
    .data;
}

/* Shop side (order.view / order.manage). */

const shopOrdersPath = (shopId: string) => `/shops/${enc(shopId)}/orders`;
const shopOrderPath = (shopId: string, orderId: string) =>
  `${shopOrdersPath(shopId)}/${enc(orderId)}`;

export function listShopOrders(shopId: string, params: ShopOrderListParams, signal?: AbortSignal) {
  return apiRequestPageWithSummary(shopOrdersPath(shopId), orderSchema, orderCountsSchema, {
    signal,
    query: {
      status: params.status === "all" ? undefined : params.status,
      q: params.q || undefined,
      page: params.page,
      pageSize: params.pageSize,
    },
    summaryKey: "counts",
  });
}

export async function getShopOrder(
  shopId: string,
  orderId: string,
  signal?: AbortSignal,
): Promise<Order> {
  return (await apiRequest(shopOrderPath(shopId, orderId), orderSchema, { signal })).data;
}

export type ShopOrderTransition =
  | { action: "accept" | "preparing" | "ready" }
  | { action: "reject" | "cancel"; body: ReasonBody }
  | { action: "confirm-payment"; body: ConfirmPaymentBody }
  | { action: "payment-not-received"; body: PaymentNotReceivedBody }
  | { action: "complete"; body: CompleteOrderBody };

/** Every shop write returns the updated order. */
export async function transitionShopOrder(
  shopId: string,
  orderId: string,
  transition: ShopOrderTransition,
): Promise<Order> {
  const body = "body" in transition ? transition.body : {};
  return (
    await apiRequest(`${shopOrderPath(shopId, orderId)}/${transition.action}`, orderSchema, {
      method: "POST",
      body,
    })
  ).data;
}
