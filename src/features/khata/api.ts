import { apiRequest, apiRequestPageWithSummary, apiRequestWithMeta } from "@/lib/api";

import {
  customerKhataSchema,
  khataAccountSchema,
  khataEntrySchema,
  khataListSummarySchema,
  khataSummarySchema,
  type KhataDebitBody,
  type KhataEntry,
  type KhataListParams,
  type KhataPaymentBody,
  type KhataSummary,
  type ReverseEntryBody,
} from "./schemas";

/* Khata (M4 contract). Reads need khata.view; writes khata.manage (owner). */

function shopPath(shopId: string): string {
  return `/shops/${encodeURIComponent(shopId)}`;
}

function customerKhataPath(shopId: string, customerId: string): string {
  return `${shopPath(shopId)}/customers/${encodeURIComponent(customerId)}/khata`;
}

export function listKhataAccounts(shopId: string, params: KhataListParams, signal?: AbortSignal) {
  return apiRequestPageWithSummary(
    `${shopPath(shopId)}/khata`,
    khataAccountSchema,
    khataListSummarySchema,
    {
      signal,
      query: {
        q: params.q || undefined,
        onlyPending: params.show === "pending" ? true : undefined,
        sort: params.sort,
        page: params.page,
        pageSize: params.pageSize,
      },
    },
  );
}

export async function getKhataSummary(shopId: string, signal?: AbortSignal): Promise<KhataSummary> {
  return (await apiRequest(`${shopPath(shopId)}/khata/summary`, khataSummarySchema, { signal }))
    .data;
}

/** The account and its entries, newest first, paginated. */
export function getCustomerKhata(
  shopId: string,
  customerId: string,
  page: { page: number; pageSize: number },
  signal?: AbortSignal,
) {
  return apiRequestWithMeta(customerKhataPath(shopId, customerId), customerKhataSchema, {
    signal,
    query: { page: page.page, pageSize: page.pageSize },
  });
}

/** A manual credit sale. */
export async function addKhataDebit(
  shopId: string,
  customerId: string,
  body: KhataDebitBody,
): Promise<KhataEntry> {
  return (
    await apiRequest(`${customerKhataPath(shopId, customerId)}/debits`, khataEntrySchema, {
      method: "POST",
      body,
    })
  ).data;
}

/** Without `billId` the server allocates to the oldest unpaid bills first. */
export async function recordKhataPayment(
  shopId: string,
  customerId: string,
  body: KhataPaymentBody,
): Promise<KhataEntry> {
  return (
    await apiRequest(`${customerKhataPath(shopId, customerId)}/payments`, khataEntrySchema, {
      method: "POST",
      body,
    })
  ).data;
}

/** Manual debits and payments only; entries are never deleted. */
export async function reverseKhataEntry(
  shopId: string,
  entryId: string,
  body: ReverseEntryBody,
): Promise<KhataEntry> {
  return (
    await apiRequest(
      `${shopPath(shopId)}/khata/entries/${encodeURIComponent(entryId)}/reverse`,
      khataEntrySchema,
      { method: "POST", body },
    )
  ).data;
}
