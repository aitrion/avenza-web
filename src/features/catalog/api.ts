import { apiRequest, apiRequestPage, type ApiPageResponse } from "@/lib/api";

import {
  categoryListSchema,
  categorySchema,
  productSchema,
  type Category,
  type CategoryStatusFilter,
  type CreateCategoryBody,
  type CreateProductBody,
  type Product,
  type ProductListParams,
  type UpdateCategoryBody,
  type UpdateProductBody,
} from "./schemas";

/* Categories and products (M3 contract). Reads need catalog.view, writes catalog.manage. */

function shopPath(shopId: string): string {
  return `/shops/${encodeURIComponent(shopId)}`;
}

export function productPath(shopId: string, productId: string): string {
  return `${shopPath(shopId)}/products/${encodeURIComponent(productId)}`;
}

/* Categories. */

export async function listCategories(
  shopId: string,
  status: CategoryStatusFilter,
  signal?: AbortSignal,
): Promise<Category[]> {
  return (
    await apiRequest(`${shopPath(shopId)}/categories`, categoryListSchema, {
      signal,
      query: { status: status === "all" ? undefined : status },
    })
  ).data;
}

export async function createCategory(shopId: string, body: CreateCategoryBody): Promise<Category> {
  return (
    await apiRequest(`${shopPath(shopId)}/categories`, categorySchema, { method: "POST", body })
  ).data;
}

export async function updateCategory(
  shopId: string,
  categoryId: string,
  body: UpdateCategoryBody,
): Promise<Category> {
  return (
    await apiRequest(
      `${shopPath(shopId)}/categories/${encodeURIComponent(categoryId)}`,
      categorySchema,
      { method: "PATCH", body },
    )
  ).data;
}

/* Products. */

export function listProducts(
  shopId: string,
  params: ProductListParams,
  signal?: AbortSignal,
): Promise<ApiPageResponse<Product>> {
  return apiRequestPage(`${shopPath(shopId)}/products`, productSchema, {
    signal,
    query: {
      q: params.q || undefined,
      categoryId: params.categoryId || undefined,
      status: params.status === "all" ? undefined : params.status,
      stock: params.stock === "all" ? undefined : params.stock,
      sort: params.sort,
      page: params.page,
      pageSize: params.pageSize,
    },
  });
}

/** Exact barcode or SKU (scanner input). Rejects with `not_found` when nothing matches. */
export async function lookupProduct(
  shopId: string,
  code: string,
  signal?: AbortSignal,
): Promise<Product> {
  return (
    await apiRequest(`${shopPath(shopId)}/products/lookup`, productSchema, {
      signal,
      query: { code },
    })
  ).data;
}

export async function getProduct(
  shopId: string,
  productId: string,
  signal?: AbortSignal,
): Promise<Product> {
  return (await apiRequest(productPath(shopId, productId), productSchema, { signal })).data;
}

export async function createProduct(shopId: string, body: CreateProductBody): Promise<Product> {
  return (await apiRequest(`${shopPath(shopId)}/products`, productSchema, { method: "POST", body }))
    .data;
}

/** Stale `version` → 409 `conflict`. */
export async function updateProduct(
  shopId: string,
  productId: string,
  body: UpdateProductBody,
): Promise<Product> {
  return (
    await apiRequest(productPath(shopId, productId), productSchema, { method: "PATCH", body })
  ).data;
}

export async function setProductActive(
  shopId: string,
  productId: string,
  active: boolean,
): Promise<Product> {
  return (
    await apiRequest(
      `${productPath(shopId, productId)}/${active ? "activate" : "deactivate"}`,
      productSchema,
      { method: "POST" },
    )
  ).data;
}
