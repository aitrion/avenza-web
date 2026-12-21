import { apiRequest } from "@/lib/api";

import {
  myDashboardSchema,
  shopDashboardSchema,
  type MyDashboard,
  type ShopDashboard,
} from "./schemas";

function dashboardPath(shopId: string): string {
  return `/shops/${encodeURIComponent(shopId)}/dashboard`;
}

/** The owner's dashboard (report.view). */
export async function getShopDashboard(
  shopId: string,
  signal?: AbortSignal,
): Promise<ShopDashboard> {
  return (await apiRequest(dashboardPath(shopId), shopDashboardSchema, { signal })).data;
}

/** The caller's own figures (bill.create): the employee dashboard. */
export async function getMyDashboard(shopId: string, signal?: AbortSignal): Promise<MyDashboard> {
  return (await apiRequest(`${dashboardPath(shopId)}/me`, myDashboardSchema, { signal })).data;
}
