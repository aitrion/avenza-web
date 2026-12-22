import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import * as api from "./api";
import type { MarketShopListParams, ProductSearchParams, ShopProductListParams } from "./schemas";

/** Public marketplace data lives under ["marketplace", …] (docs/CONVENTIONS.md). */
export const marketplaceKeys = {
  all: () => ["marketplace"] as const,
  shops: (params: MarketShopListParams) => ["marketplace", "shops", "list", params] as const,
  shop: (shopIdOrSlug: string) => ["marketplace", "shops", "detail", shopIdOrSlug] as const,
  products: (shopId: string, params: ShopProductListParams) =>
    ["marketplace", "shops", shopId, "products", params] as const,
  search: (params: ProductSearchParams) => ["marketplace", "search", params] as const,
  categories: (pinCode: string) => ["marketplace", "categories", pinCode] as const,
  /** Needs a signed-in user; the whole cache is cleared on logout. */
  paymentOptions: (shopId: string) => ["marketplace", "shops", shopId, "payment-options"] as const,
};

export const marketplaceQueries = {
  shops: (params: MarketShopListParams) =>
    queryOptions({
      queryKey: marketplaceKeys.shops(params),
      queryFn: ({ signal }) => api.listMarketShops(params, signal),
      placeholderData: keepPreviousData,
    }),
  shop: (shopIdOrSlug: string) =>
    queryOptions({
      queryKey: marketplaceKeys.shop(shopIdOrSlug),
      queryFn: ({ signal }) => api.getMarketShop(shopIdOrSlug, signal),
    }),
  products: (shopId: string, params: ShopProductListParams) =>
    queryOptions({
      queryKey: marketplaceKeys.products(shopId, params),
      queryFn: ({ signal }) => api.listShopProducts(shopId, params, signal),
      placeholderData: keepPreviousData,
    }),
  search: (params: ProductSearchParams) =>
    queryOptions({
      queryKey: marketplaceKeys.search(params),
      queryFn: ({ signal }) => api.searchProducts(params, signal),
      placeholderData: keepPreviousData,
    }),
  categories: (pinCode: string) =>
    queryOptions({
      queryKey: marketplaceKeys.categories(pinCode),
      queryFn: ({ signal }) => api.listMarketCategories(pinCode, signal),
      staleTime: 5 * 60_000,
    }),
  paymentOptions: (shopId: string) =>
    queryOptions({
      queryKey: marketplaceKeys.paymentOptions(shopId),
      queryFn: ({ signal }) => api.getPaymentOptions(shopId, signal),
    }),
};
