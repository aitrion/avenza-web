import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import { shopScopeKey } from "@/features/shops/keys";

import * as api from "./api";
import type { CategoryStatusFilter, ProductListParams } from "./schemas";

export const categoryKeys = {
  all: (shopId: string) => [...shopScopeKey(shopId), "categories"] as const,
  list: (shopId: string, status: CategoryStatusFilter) =>
    [...categoryKeys.all(shopId), "list", { status }] as const,
};

export const productKeys = {
  all: (shopId: string) => [...shopScopeKey(shopId), "products"] as const,
  lists: (shopId: string) => [...productKeys.all(shopId), "list"] as const,
  list: (shopId: string, params: ProductListParams) =>
    [...productKeys.lists(shopId), params] as const,
  detail: (shopId: string, productId: string) =>
    [...productKeys.all(shopId), "detail", productId] as const,
  lookup: (shopId: string, code: string) => [...productKeys.all(shopId), "lookup", code] as const,
};

/** The quick search the product picker runs: active products, first page. */
export const PRODUCT_SEARCH_PAGE_SIZE = 8;

export function productSearchParams(q: string): ProductListParams {
  return {
    q,
    categoryId: "",
    status: "active",
    stock: "all",
    sort: "name",
    page: 1,
    pageSize: PRODUCT_SEARCH_PAGE_SIZE,
  };
}

export const catalogQueries = {
  categories: (shopId: string, status: CategoryStatusFilter = "active") =>
    queryOptions({
      queryKey: categoryKeys.list(shopId, status),
      queryFn: ({ signal }) => api.listCategories(shopId, status, signal),
    }),
  products: (shopId: string, params: ProductListParams) =>
    queryOptions({
      queryKey: productKeys.list(shopId, params),
      queryFn: ({ signal }) => api.listProducts(shopId, params, signal),
      placeholderData: keepPreviousData,
    }),
  product: (shopId: string, productId: string) =>
    queryOptions({
      queryKey: productKeys.detail(shopId, productId),
      queryFn: ({ signal }) => api.getProduct(shopId, productId, signal),
    }),
  lookup: (shopId: string, code: string) =>
    queryOptions({
      queryKey: productKeys.lookup(shopId, code),
      queryFn: ({ signal }) => api.lookupProduct(shopId, code, signal),
      staleTime: 0,
      retry: false,
    }),
};
