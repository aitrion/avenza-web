"use client";

import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";

import { shopScopeKey } from "@/features/shops/keys";

import * as api from "./api";
import { categoryKeys, productKeys } from "./queries";
import type {
  CreateCategoryBody,
  CreateProductBody,
  Product,
  UpdateCategoryBody,
  UpdateProductBody,
} from "./schemas";

/** Inventory summaries, low-stock lists and movements change with every product write. */
const inventoryKey = (shopId: string) => [...shopScopeKey(shopId), "inventory"] as const;

/**
 * Stores the server's product in its detail query, then refetches every list,
 * category count and inventory view in the background. Exported for the
 * inventory feature (stock-in and adjust return the product too).
 */
export function storeProduct(queryClient: QueryClient, shopId: string, product: Product) {
  queryClient.setQueryData(productKeys.detail(shopId, product.id), product);
  void queryClient.invalidateQueries({ queryKey: productKeys.lists(shopId) });
  void queryClient.invalidateQueries({ queryKey: categoryKeys.all(shopId) });
  void queryClient.invalidateQueries({ queryKey: inventoryKey(shopId) });
}

export function useCreateProductMutation(shopId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateProductBody) => api.createProduct(shopId, body),
    onSuccess: (product) => storeProduct(queryClient, shopId, product),
  });
}

export function useUpdateProductMutation(shopId: string, productId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateProductBody) => api.updateProduct(shopId, productId, body),
    onSuccess: (product) => storeProduct(queryClient, shopId, product),
  });
}

export function useSetProductActiveMutation(shopId: string, productId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (active: boolean) => api.setProductActive(shopId, productId, active),
    onSuccess: (product) => storeProduct(queryClient, shopId, product),
  });
}

export function useCreateCategoryMutation(shopId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateCategoryBody) => api.createCategory(shopId, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoryKeys.all(shopId) }),
  });
}

export function useUpdateCategoryMutation(shopId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ categoryId, body }: { categoryId: string; body: UpdateCategoryBody }) =>
      api.updateCategory(shopId, categoryId, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: categoryKeys.all(shopId) });
      // Products show their category's name.
      void queryClient.invalidateQueries({ queryKey: productKeys.all(shopId) });
    },
  });
}

/** Applies several sortOrder writes (one category moved up or down), then refetches once. */
export function useReorderCategoriesMutation(shopId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (writes: { id: string; sortOrder: number }[]) =>
      Promise.all(writes.map(({ id, sortOrder }) => api.updateCategory(shopId, id, { sortOrder }))),
    onSettled: () => queryClient.invalidateQueries({ queryKey: categoryKeys.all(shopId) }),
  });
}
