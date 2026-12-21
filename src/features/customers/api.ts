import { apiRequest, apiRequestPage, type ApiPageResponse } from "@/lib/api";
import { billSummarySchema, type BillSummary } from "@/features/billing/schemas";

import {
  shopCustomerSchema,
  type CreateCustomerBody,
  type CustomerListParams,
  type ShopCustomer,
  type UpdateCustomerBody,
} from "./schemas";

/* Shop customers (M4 contract). Reads need customer.view. */

function customersPath(shopId: string): string {
  return `/shops/${encodeURIComponent(shopId)}/customers`;
}

export function customerPath(shopId: string, customerId: string): string {
  return `${customersPath(shopId)}/${encodeURIComponent(customerId)}`;
}

export function listCustomers(
  shopId: string,
  params: CustomerListParams,
  signal?: AbortSignal,
): Promise<ApiPageResponse<ShopCustomer>> {
  return apiRequestPage(customersPath(shopId), shopCustomerSchema, {
    signal,
    query: {
      q: params.q || undefined,
      hasBalance: params.balance === "balance" ? true : undefined,
      sort: params.sort,
      page: params.page,
      pageSize: params.pageSize,
    },
  });
}

/** Exact phone match. Rejects with `not_found` when the shop has no such customer. */
export async function lookupCustomer(
  shopId: string,
  phone: string,
  signal?: AbortSignal,
): Promise<ShopCustomer> {
  return (
    await apiRequest(`${customersPath(shopId)}/lookup`, shopCustomerSchema, {
      signal,
      query: { phone },
    })
  ).data;
}

export async function getCustomer(
  shopId: string,
  customerId: string,
  signal?: AbortSignal,
): Promise<ShopCustomer> {
  return (await apiRequest(customerPath(shopId, customerId), shopCustomerSchema, { signal })).data;
}

/** customer.create. `phone_taken` when another customer of this shop has the phone. */
export async function createCustomer(
  shopId: string,
  body: CreateCustomerBody,
): Promise<ShopCustomer> {
  return (await apiRequest(customersPath(shopId), shopCustomerSchema, { method: "POST", body }))
    .data;
}

/** customer.manage. */
export async function updateCustomer(
  shopId: string,
  customerId: string,
  body: UpdateCustomerBody,
): Promise<ShopCustomer> {
  return (
    await apiRequest(customerPath(shopId, customerId), shopCustomerSchema, {
      method: "PATCH",
      body,
    })
  ).data;
}

/** The customer's bills; employees without bill.view_all get only their own. */
export function listCustomerBills(
  shopId: string,
  customerId: string,
  page: { page: number; pageSize: number },
  signal?: AbortSignal,
): Promise<ApiPageResponse<BillSummary>> {
  return apiRequestPage(`${customerPath(shopId, customerId)}/bills`, billSummarySchema, {
    signal,
    query: { page: page.page, pageSize: page.pageSize },
  });
}
