import { apiRequest, apiRequestPageWithSummary } from "@/lib/api";

import {
  billListSummarySchema,
  billPreviewSchema,
  billSchema,
  billSummarySchema,
  type Bill,
  type BillListQuery,
  type BillPreview,
  type CancelBillBody,
  type CreateBillBody,
} from "./schemas";

/* Bills (M4 contract). */

function billsPath(shopId: string): string {
  return `/shops/${encodeURIComponent(shopId)}/bills`;
}

export function billPath(shopId: string, billId: string): string {
  return `${billsPath(shopId)}/${encodeURIComponent(billId)}`;
}

/** Server-calculated totals for a draft (bill.create). Nothing is saved. */
export async function previewBill(
  shopId: string,
  body: CreateBillBody,
  signal?: AbortSignal,
): Promise<BillPreview> {
  return (
    await apiRequest(`${billsPath(shopId)}/preview`, billPreviewSchema, {
      method: "POST",
      body,
      signal,
    })
  ).data;
}

/**
 * Saves a bill (bill.create). `idempotencyKey` is one UUID per logical attempt,
 * reused on retry, so a repeated request returns the original bill instead of
 * deducting stock twice.
 */
export async function createBill(
  shopId: string,
  body: CreateBillBody,
  idempotencyKey: string,
): Promise<Bill> {
  return (await apiRequest(billsPath(shopId), billSchema, { method: "POST", body, idempotencyKey }))
    .data;
}

/** Without bill.view_all the server only returns the caller's own bills. */
export function listBills(shopId: string, query: BillListQuery, signal?: AbortSignal) {
  return apiRequestPageWithSummary(billsPath(shopId), billSummarySchema, billListSummarySchema, {
    signal,
    query: {
      q: query.q || undefined,
      from: query.from || undefined,
      to: query.to || undefined,
      status: query.status === "all" ? undefined : query.status,
      paymentStatus: query.paymentStatus === "all" ? undefined : query.paymentStatus,
      paymentMethod: query.paymentMethod === "all" ? undefined : query.paymentMethod,
      createdBy: query.createdBy || undefined,
      sort: query.sort,
      page: query.page,
      pageSize: query.pageSize,
    },
  });
}

export async function getBill(shopId: string, billId: string, signal?: AbortSignal): Promise<Bill> {
  return (await apiRequest(billPath(shopId, billId), billSchema, { signal })).data;
}

/** bill.cancel: completed → cancelled once. */
export async function cancelBill(
  shopId: string,
  billId: string,
  body: CancelBillBody,
): Promise<Bill> {
  return (
    await apiRequest(`${billPath(shopId, billId)}/cancel`, billSchema, { method: "POST", body })
  ).data;
}
