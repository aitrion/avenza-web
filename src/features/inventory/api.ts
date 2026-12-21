import { apiRequest, apiRequestPage, type ApiPageResponse } from "@/lib/api";
import { productPath } from "@/features/catalog/api";
import { productSchema, type Product } from "@/features/catalog/schemas";
import { z } from "zod";

import {
  inventorySummarySchema,
  stockMovementSchema,
  type AdjustBody,
  type InventorySummary,
  type MovementListParams,
  type StockInBody,
  type StockMovement,
} from "./schemas";

/* Inventory (M3 contract). Stock changes only through these endpoints. */

function shopPath(shopId: string): string {
  return `/shops/${encodeURIComponent(shopId)}`;
}

/** Needs inventory.stock_in. */
export async function stockIn(
  shopId: string,
  productId: string,
  body: StockInBody,
): Promise<Product> {
  return (
    await apiRequest(`${productPath(shopId, productId)}/stock-in`, productSchema, {
      method: "POST",
      body,
    })
  ).data;
}

/** Needs inventory.adjust. Going below 0 → 409 `insufficient_stock` with `details.available`. */
export async function adjustStock(
  shopId: string,
  productId: string,
  body: AdjustBody,
): Promise<Product> {
  return (
    await apiRequest(`${productPath(shopId, productId)}/adjust`, productSchema, {
      method: "POST",
      body,
    })
  ).data;
}

export function listStockMovements(
  shopId: string,
  params: MovementListParams,
  signal?: AbortSignal,
): Promise<ApiPageResponse<StockMovement>> {
  return apiRequestPage(`${shopPath(shopId)}/stock-movements`, stockMovementSchema, {
    signal,
    query: {
      productId: params.productId || undefined,
      type: params.type === "all" ? undefined : params.type,
      from: params.from || undefined,
      to: params.to || undefined,
      page: params.page,
      pageSize: params.pageSize,
    },
  });
}

export async function getInventorySummary(
  shopId: string,
  signal?: AbortSignal,
): Promise<InventorySummary> {
  return (
    await apiRequest(`${shopPath(shopId)}/inventory/summary`, inventorySummarySchema, { signal })
  ).data;
}

/** Out of stock first. `limit` ≤ 100. */
export async function getLowStock(
  shopId: string,
  limit: number,
  signal?: AbortSignal,
): Promise<Product[]> {
  return (
    await apiRequest(`${shopPath(shopId)}/inventory/low-stock`, z.array(productSchema), {
      signal,
      query: { limit: Math.min(Math.max(limit, 1), 100) },
    })
  ).data;
}
