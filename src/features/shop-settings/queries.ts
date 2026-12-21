import { queryOptions } from "@tanstack/react-query";

import { shopScopeKey } from "@/features/shops/keys";

import { getPaymentQr, getShop } from "./api";

export const shopSettingsKeys = {
  detail: (shopId: string) => [...shopScopeKey(shopId), "profile"] as const,
  /** Keyed by the image version so a new upload never shows a cached old image. */
  paymentQr: (shopId: string, version: string) =>
    [...shopScopeKey(shopId), "payment-qr", version] as const,
};

export const shopSettingsQueries = {
  detail: (shopId: string) =>
    queryOptions({
      queryKey: shopSettingsKeys.detail(shopId),
      queryFn: ({ signal }) => getShop(shopId, signal),
    }),
  paymentQr: (shopId: string, version: string) =>
    queryOptions({
      queryKey: shopSettingsKeys.paymentQr(shopId, version),
      queryFn: ({ signal }) => getPaymentQr(shopId, signal),
      staleTime: Infinity,
    }),
};
