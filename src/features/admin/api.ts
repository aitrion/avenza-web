import { z } from "zod";

import { apiRequest, apiRequestPage, type ApiPageResponse } from "@/lib/api";
import {
  shopSchema,
  shopSummarySchema,
  type Shop,
  type ShopSummary,
} from "@/features/shops/schemas";

import {
  adminDashboardSchema,
  auditEntrySchema,
  customerSummarySchema,
  platformSettingsSchema,
  type AdminDashboard,
  type AuditEntry,
  type CreateShopBody,
  type CustomerListParams,
  type CustomerSummary,
  type PageParams,
  type PlatformSettings,
  type ShopListParams,
  type UpdateShopBody,
} from "./schemas";

/*
 * Platform-admin endpoints (M2 contract). All require platformRole super_admin;
 * the backend audits every write.
 */

const noContent = z.unknown();

function shopPath(shopId: string): string {
  return `/admin/shops/${encodeURIComponent(shopId)}`;
}

export async function getDashboard(signal?: AbortSignal): Promise<AdminDashboard> {
  return (await apiRequest("/admin/dashboard", adminDashboardSchema, { signal })).data;
}

export function listShops(
  params: ShopListParams,
  signal?: AbortSignal,
): Promise<ApiPageResponse<ShopSummary>> {
  return apiRequestPage("/admin/shops", shopSummarySchema, {
    signal,
    query: {
      q: params.q || undefined,
      status: params.status === "all" ? undefined : params.status,
      sort: params.sort,
      page: params.page,
      pageSize: params.pageSize,
    },
  });
}

export async function getShop(shopId: string, signal?: AbortSignal): Promise<Shop> {
  return (await apiRequest(shopPath(shopId), shopSchema, { signal })).data;
}

export async function createShop(body: CreateShopBody): Promise<Shop> {
  return (await apiRequest("/admin/shops", shopSchema, { method: "POST", body })).data;
}

export async function updateShop(shopId: string, body: UpdateShopBody): Promise<Shop> {
  return (await apiRequest(shopPath(shopId), shopSchema, { method: "PATCH", body })).data;
}

export async function suspendShop(shopId: string, reason: string): Promise<Shop> {
  return (
    await apiRequest(`${shopPath(shopId)}/suspend`, shopSchema, {
      method: "POST",
      body: { reason },
    })
  ).data;
}

export async function activateShop(shopId: string): Promise<Shop> {
  return (
    await apiRequest(`${shopPath(shopId)}/activate`, shopSchema, { method: "POST", body: {} })
  ).data;
}

/** 202; `conflict` when the owner already accepted. */
export async function resendShopInvite(shopId: string): Promise<void> {
  await apiRequest(`${shopPath(shopId)}/resend-invite`, noContent, { method: "POST" });
}

export function listCustomers(
  params: CustomerListParams,
  signal?: AbortSignal,
): Promise<ApiPageResponse<CustomerSummary>> {
  return apiRequestPage("/admin/customers", customerSummarySchema, {
    signal,
    query: { q: params.q || undefined, page: params.page, pageSize: params.pageSize },
  });
}

export async function getCustomer(userId: string, signal?: AbortSignal): Promise<CustomerSummary> {
  return (
    await apiRequest(`/admin/customers/${encodeURIComponent(userId)}`, customerSummarySchema, {
      signal,
    })
  ).data;
}

export async function getSettings(signal?: AbortSignal): Promise<PlatformSettings> {
  return (await apiRequest("/admin/settings", platformSettingsSchema, { signal })).data;
}

export async function updateSettings(
  body: Partial<Omit<PlatformSettings, "updatedAt">>,
): Promise<PlatformSettings> {
  return (await apiRequest("/admin/settings", platformSettingsSchema, { method: "PATCH", body }))
    .data;
}

export function listAuditLogs(
  params: PageParams,
  signal?: AbortSignal,
): Promise<ApiPageResponse<AuditEntry>> {
  return apiRequestPage("/admin/audit-logs", auditEntrySchema, {
    signal,
    query: { page: params.page, pageSize: params.pageSize },
  });
}
