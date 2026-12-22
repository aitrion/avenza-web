import { apiRequest, apiRequestPage } from "@/lib/api";

import {
  comparedProductSchema,
  marketCategoryListSchema,
  marketProductSchema,
  marketShopDetailSchema,
  marketShopSchema,
  paymentOptionsSchema,
  type MarketCategory,
  type MarketShopDetail,
  type MarketShopListParams,
  type PaymentOptions,
  type ProductSearchParams,
  type ShopProductListParams,
} from "./schemas";

/* Public marketplace (M6). No sign-in needed, except payment options. */

const enc = encodeURIComponent;

export function listMarketShops(params: MarketShopListParams, signal?: AbortSignal) {
  return apiRequestPage("/marketplace/shops", marketShopSchema, {
    signal,
    query: {
      pinCode: params.pinCode,
      q: params.q || undefined,
      page: params.page,
      pageSize: params.pageSize,
    },
  });
}

/** By ID or slug. */
export async function getMarketShop(
  shopIdOrSlug: string,
  signal?: AbortSignal,
): Promise<MarketShopDetail> {
  return (
    await apiRequest(`/marketplace/shops/${enc(shopIdOrSlug)}`, marketShopDetailSchema, { signal })
  ).data;
}

export function listShopProducts(
  shopId: string,
  params: ShopProductListParams,
  signal?: AbortSignal,
) {
  return apiRequestPage(`/marketplace/shops/${enc(shopId)}/products`, marketProductSchema, {
    signal,
    query: {
      q: params.q || undefined,
      categoryId: params.categoryId || undefined,
      inStock: params.inStock ? true : undefined,
      sort: params.sort,
      page: params.page,
      pageSize: params.pageSize,
    },
  });
}

/** Price comparison across the visible shops in a PIN code. */
export function searchProducts(params: ProductSearchParams, signal?: AbortSignal) {
  return apiRequestPage("/marketplace/products/search", comparedProductSchema, {
    signal,
    query: {
      pinCode: params.pinCode,
      q: params.q || undefined,
      categoryName: params.categoryName || undefined,
      page: params.page,
      pageSize: params.pageSize,
    },
  });
}

export async function listMarketCategories(
  pinCode: string,
  signal?: AbortSignal,
): Promise<MarketCategory[]> {
  return (
    await apiRequest("/marketplace/categories", marketCategoryListSchema, {
      signal,
      query: { pinCode: pinCode || undefined },
    })
  ).data;
}

/** Bearer: how a signed-in customer can pay this shop. */
export async function getPaymentOptions(
  shopId: string,
  signal?: AbortSignal,
): Promise<PaymentOptions> {
  return (
    await apiRequest(`/marketplace/shops/${enc(shopId)}/payment-options`, paymentOptionsSchema, {
      signal,
    })
  ).data;
}
