import { z } from "zod";

import {
  optionalEmailInputSchema,
  optionalGstinInputSchema,
  optionalPhoneInputSchema,
} from "@/validations/common";

/* Shop customers (M4 contract in avenza/V1_BUILD_SPEC.md). */

function nullable<T extends z.ZodType>(schema: T) {
  return schema.nullish().transform((value) => value ?? null);
}

export const shopCustomerSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  phone: nullable(z.string()),
  email: nullable(z.string()),
  address: nullable(z.string()),
  gstin: nullable(z.string()),
  notes: nullable(z.string()),
  /** Linked to a registered AVENZA user by phone (D12). */
  hasAvenzaAccount: z.boolean(),
  stats: z.object({
    billCount: z.number().int(),
    totalBilledPaise: z.number().int(),
    lastPurchaseAt: nullable(z.string()),
  }),
  /** > 0: the customer owes the shop. */
  khataBalancePaise: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type ShopCustomer = z.infer<typeof shopCustomerSchema>;

/* List parameters (GET /shops/{shopId}/customers). */

export const CUSTOMER_SORTS = ["name", "-lastPurchaseAt", "-khataBalance"] as const;
export type CustomerSort = (typeof CUSTOMER_SORTS)[number];

export const CUSTOMER_SORT_LABELS: Record<CustomerSort, string> = {
  name: "Name (A–Z)",
  "-lastPurchaseAt": "Recent purchase",
  "-khataBalance": "Highest balance",
};

export const CUSTOMER_BALANCE_FILTERS = ["all", "balance"] as const;
export type CustomerBalanceFilter = (typeof CUSTOMER_BALANCE_FILTERS)[number];

export interface CustomerListParams {
  q: string;
  balance: CustomerBalanceFilter;
  sort: CustomerSort;
  page: number;
  pageSize: number;
}

/** The quick search the POS customer picker runs. */
export const CUSTOMER_SEARCH_PAGE_SIZE = 6;
export function customerSearchParams(q: string): CustomerListParams {
  return { q, balance: "all", sort: "name", page: 1, pageSize: CUSTOMER_SEARCH_PAGE_SIZE };
}

/* Request bodies. */

export interface CreateCustomerBody {
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  gstin?: string;
  notes?: string;
}

/** PATCH: only edited fields; `null` clears an optional one. */
export interface UpdateCustomerBody {
  name?: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  gstin?: string | null;
  notes?: string | null;
}

/* Form. */

function optionalText(max: number) {
  return z.string().trim().max(max, `Use at most ${max} characters.`);
}

export const customerFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter the customer's name (at least 2 characters).")
    .max(100, "Use at most 100 characters."),
  phone: optionalPhoneInputSchema,
  email: optionalEmailInputSchema,
  address: optionalText(300),
  gstin: optionalGstinInputSchema,
  notes: optionalText(500),
});
export type CustomerFormInput = z.input<typeof customerFormSchema>;
export type CustomerFormOutput = z.output<typeof customerFormSchema>;

export const CUSTOMER_FORM_FIELDS = [
  "name",
  "phone",
  "email",
  "address",
  "gstin",
  "notes",
] as const;

export function emptyCustomerForm(prefill: Partial<CustomerFormInput> = {}): CustomerFormInput {
  return { name: "", phone: "", email: "", address: "", gstin: "", notes: "", ...prefill };
}

export function customerToForm(customer: ShopCustomer): CustomerFormInput {
  return {
    name: customer.name,
    phone: customer.phone ?? "",
    email: customer.email ?? "",
    address: customer.address ?? "",
    gstin: customer.gstin ?? "",
    notes: customer.notes ?? "",
  };
}

/** Form values → POST body, leaving blank optional fields out. */
export function toCreateCustomerBody(values: CustomerFormOutput): CreateCustomerBody {
  const body: CreateCustomerBody = { name: values.name };
  for (const key of ["phone", "email", "address", "gstin", "notes"] as const) {
    if (values[key] !== "") body[key] = values[key];
  }
  return body;
}

/**
 * Form values → PATCH body: only fields that changed, blanks as `null`. The
 * phone compares by digits so "+91 98…" and "98…" don't count as a change.
 */
export function toUpdateCustomerBody(
  values: CustomerFormOutput,
  customer: ShopCustomer,
): UpdateCustomerBody {
  const body: UpdateCustomerBody = {};
  if (values.name !== customer.name) body.name = values.name;
  for (const key of ["phone", "email", "address", "gstin", "notes"] as const) {
    const next = values[key] === "" ? null : values[key];
    const current = customer[key];
    const same =
      key === "phone" && next !== null && current !== null
        ? next.replace(/^\+91/, "") === current.replace(/^\+91/, "")
        : next === current;
    if (!same) body[key] = next;
  }
  return body;
}

/** "+919812345678" → "+91 98123 45678" for display. Other formats pass through. */
export function formatPhone(phone: string | null | undefined): string {
  if (!phone) return "";
  const match = /^\+91(\d{5})(\d{5})$/.exec(phone);
  return match ? `+91 ${match[1]} ${match[2]}` : phone;
}

/** True when the text is a complete phone number (10 digits or E.164), ready for an exact lookup. */
export function isCompletePhone(value: string): boolean {
  return /^(?:[6-9]\d{9}|\+[1-9]\d{7,14})$/.test(value.replace(/[\s\-()]/g, ""));
}
