import { customerKhataSchema } from "@/features/khata/schemas";
import { apiRequest, apiRequestPage, apiRequestWithMeta } from "@/lib/api";

import {
  myBillSchema,
  myBillSummarySchema,
  myKhataSchema,
  type MyBill,
  type MyBillListParams,
  type MyKhata,
} from "./schemas";

/* The signed-in customer's bills and khata (M6). Read-only. */

const enc = encodeURIComponent;

export function listMyBills(params: MyBillListParams, signal?: AbortSignal) {
  return apiRequestPage("/me/bills", myBillSummarySchema, {
    signal,
    query: { shopId: params.shopId || undefined, page: params.page, pageSize: params.pageSize },
  });
}

/** 404 when the bill is not the caller's. */
export async function getMyBill(billId: string, signal?: AbortSignal): Promise<MyBill> {
  return (await apiRequest(`/me/bills/${enc(billId)}`, myBillSchema, { signal })).data;
}

export async function getMyKhata(signal?: AbortSignal): Promise<MyKhata> {
  return (await apiRequest("/me/khata", myKhataSchema, { signal })).data;
}

/** The account at one shop and its entries, newest first. */
export function getMyShopKhata(
  shopId: string,
  page: { page: number; pageSize: number },
  signal?: AbortSignal,
) {
  return apiRequestWithMeta(`/me/khata/${enc(shopId)}`, customerKhataSchema, {
    signal,
    query: { page: page.page, pageSize: page.pageSize },
  });
}
