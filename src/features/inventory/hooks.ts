"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { storeProduct } from "@/features/catalog/hooks";

import * as api from "./api";
import type { AdjustBody, StockInBody } from "./schemas";

export function useStockInMutation(shopId: string, productId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: StockInBody) => api.stockIn(shopId, productId, body),
    onSuccess: (product) => storeProduct(queryClient, shopId, product),
  });
}

export function useAdjustStockMutation(shopId: string, productId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: AdjustBody) => api.adjustStock(shopId, productId, body),
    onSuccess: (product) => storeProduct(queryClient, shopId, product),
  });
}
