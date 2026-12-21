import { z } from "zod";

import { addressSchema } from "@/features/shops/schemas";

/* Bills (M4 contract in avenza/V1_BUILD_SPEC.md). Every amount is the server's. */

function nullable<T extends z.ZodType>(schema: T) {
  return schema.nullish().transform((value) => value ?? null);
}

export const PAYMENT_METHODS = ["cash", "upi", "card", "other"] as const;
export const paymentMethodSchema = z.enum(PAYMENT_METHODS);
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Cash",
  upi: "UPI",
  card: "Card",
  other: "Other",
};

/** A method label that tolerates values added later. */
export function paymentMethodLabel(method: string | null | undefined): string {
  if (!method) return "—";
  return PAYMENT_METHOD_LABELS[method as PaymentMethod] ?? method;
}

export const PAYMENT_STATUSES = ["paid", "partial", "pending"] as const;
export const paymentStatusSchema = z.enum(PAYMENT_STATUSES);
export type PaymentStatus = z.infer<typeof paymentStatusSchema>;

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  paid: "Paid",
  partial: "Partly paid",
  pending: "Pending",
};

export const BILL_STATUSES = ["completed", "cancelled"] as const;
export const billStatusSchema = z.enum(BILL_STATUSES);
export type BillStatus = z.infer<typeof billStatusSchema>;

export const discountTypeSchema = z.enum(["amount", "percent"]);
export type DiscountType = z.infer<typeof discountTypeSchema>;

export const billCustomerSchema = z.object({
  shopCustomerId: nullable(z.string()),
  name: z.string(),
  phone: nullable(z.string()),
  address: nullable(z.string()),
  gstin: nullable(z.string()),
});
export type BillCustomer = z.infer<typeof billCustomerSchema>;

export const billItemSchema = z.object({
  productId: z.string(),
  name: z.string(),
  sku: z.string(),
  hsnCode: nullable(z.string()),
  unit: z.string(),
  batchNo: nullable(z.string()),
  expiryDate: nullable(z.string()),
  quantity: z.number().int(),
  freeQuantity: z.number().int(),
  unitPricePaise: z.number().int(),
  mrpPaise: nullable(z.number().int()),
  discountPaise: z.number().int(),
  taxRateBps: z.number().int(),
  taxablePaise: z.number().int(),
  taxPaise: z.number().int(),
  cgstPaise: z.number().int(),
  sgstPaise: z.number().int(),
  totalPaise: z.number().int(),
});
export type BillItem = z.infer<typeof billItemSchema>;

export const billTotalsSchema = z.object({
  subtotalPaise: z.number().int(),
  discountPaise: z.number().int(),
  taxablePaise: z.number().int(),
  taxPaise: z.number().int(),
  cgstPaise: z.number().int(),
  sgstPaise: z.number().int(),
  roundOffPaise: z.number().int(),
  grandTotalPaise: z.number().int(),
});
export type BillTotals = z.infer<typeof billTotalsSchema>;

export const taxBreakdownRowSchema = z.object({
  rateBps: z.number().int(),
  taxablePaise: z.number().int(),
  cgstPaise: z.number().int(),
  sgstPaise: z.number().int(),
  taxPaise: z.number().int(),
});
export type TaxBreakdownRow = z.infer<typeof taxBreakdownRowSchema>;

export const billDiscountSchema = nullable(
  z.object({ type: discountTypeSchema, value: z.number().int() }),
);

export const billPaymentSchema = z.object({
  method: z.union([paymentMethodSchema, z.string()]),
  paidPaise: z.number().int(),
  duePaise: z.number().int(),
  status: z.union([paymentStatusSchema, z.string()]),
  reference: nullable(z.string()),
});
export type BillPayment = z.infer<typeof billPaymentSchema>;

export const sellerSchema = z.object({
  name: z.string(),
  address: addressSchema,
  phone: nullable(z.string()),
  email: nullable(z.string()),
  gstin: nullable(z.string()),
  invoice: z.object({
    footerNote: nullable(z.string()),
    termsText: nullable(z.string()),
    showGstBreakup: z.boolean(),
  }),
});
export type Seller = z.infer<typeof sellerSchema>;

const actorSchema = z.object({ userId: z.string(), name: z.string() });

export const billSchema = z.object({
  id: z.string().min(1),
  /** "{prefix}/{FY}/{seq}", e.g. INV/2026-27/00042. */
  invoiceNumber: z.string(),
  financialYear: z.string(),
  billDate: z.string(),
  status: z.union([billStatusSchema, z.string()]),
  customer: billCustomerSchema,
  items: z.array(billItemSchema),
  totals: billTotalsSchema,
  taxBreakdown: z.array(taxBreakdownRowSchema),
  discount: billDiscountSchema,
  payment: billPaymentSchema,
  seller: sellerSchema,
  createdBy: actorSchema,
  notes: nullable(z.string()),
  cancelledBy: nullable(actorSchema),
  cancelReason: nullable(z.string()),
  cancelledAt: nullable(z.string()),
  orderId: nullable(z.string()),
  createdAt: z.string(),
});
export type Bill = z.infer<typeof billSchema>;

/**
 * POST …/bills/preview: a Bill-shaped result that is not saved (no invoice
 * number). Only the calculated parts are required, so the POS keeps working if
 * the preview leaves out fields that only a saved bill has.
 */
export const billPreviewSchema = z.object({
  items: z.array(billItemSchema),
  totals: billTotalsSchema,
  taxBreakdown: z
    .array(taxBreakdownRowSchema)
    .optional()
    .transform((rows) => rows ?? []),
  discount: billDiscountSchema,
  payment: billPaymentSchema.optional(),
});
export type BillPreview = z.infer<typeof billPreviewSchema>;

export const billSummarySchema = z.object({
  id: z.string().min(1),
  invoiceNumber: z.string(),
  billDate: z.string(),
  status: z.union([billStatusSchema, z.string()]),
  customer: z.object({ name: z.string(), phone: nullable(z.string()) }),
  itemCount: z.number().int(),
  grandTotalPaise: z.number().int(),
  payment: z.object({
    method: z.union([paymentMethodSchema, z.string()]),
    paidPaise: z.number().int(),
    duePaise: z.number().int(),
    status: z.union([paymentStatusSchema, z.string()]),
  }),
  createdBy: actorSchema,
  createdAt: z.string(),
});
export type BillSummary = z.infer<typeof billSummarySchema>;

export const billListSummarySchema = z.object({
  count: z.number().int(),
  grandTotalPaise: z.number().int(),
  paidPaise: z.number().int(),
  duePaise: z.number().int(),
});
export type BillListSummary = z.infer<typeof billListSummarySchema>;

/* List parameters (GET /shops/{shopId}/bills). */

export const BILL_SORTS = ["-createdAt", "-grandTotal"] as const;
export type BillSort = (typeof BILL_SORTS)[number];
export const BILL_SORT_LABELS: Record<BillSort, string> = {
  "-createdAt": "Newest first",
  "-grandTotal": "Highest amount",
};

export const BILL_STATUS_FILTERS = ["all", ...BILL_STATUSES] as const;
export type BillStatusFilter = (typeof BILL_STATUS_FILTERS)[number];
export const PAYMENT_STATUS_FILTERS = ["all", ...PAYMENT_STATUSES] as const;
export type PaymentStatusFilter = (typeof PAYMENT_STATUS_FILTERS)[number];
export const PAYMENT_METHOD_FILTERS = ["all", ...PAYMENT_METHODS] as const;
export type PaymentMethodFilter = (typeof PAYMENT_METHOD_FILTERS)[number];

export interface BillListQuery {
  q: string;
  from: string;
  to: string;
  status: BillStatusFilter;
  paymentStatus: PaymentStatusFilter;
  paymentMethod: PaymentMethodFilter;
  createdBy: string;
  sort: BillSort;
  page: number;
  pageSize: number;
}

/* Create / preview body. */

export type BillCustomerInput =
  { shopCustomerId: string } | { name: string; phone?: string; address?: string; gstin?: string };

export interface BillItemInput {
  productId: string;
  quantity: number;
  freeQuantity?: number;
  unitPricePaise?: number;
}

export interface CreateBillBody {
  customer?: BillCustomerInput;
  items: BillItemInput[];
  discount?: { type: DiscountType; value: number };
  payment: { method: PaymentMethod; paidPaise: number; reference?: string };
  billDate?: string;
  notes?: string;
}

export interface CancelBillBody {
  reason: string;
}

export const cancelBillFormSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Say why the bill is cancelled (at least 3 characters).")
    .max(300, "Use at most 300 characters."),
});
export type CancelBillFormValues = z.infer<typeof cancelBillFormSchema>;

/* Formatting helpers. */

/** "INV/2026-27/00042" → "Invoice-INV-2026-27-00042.pdf". */
export function invoiceFileName(invoiceNumber: string | null | undefined): string {
  const safe = (invoiceNumber ?? "")
    .trim()
    .replace(/[^\w.-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `Invoice-${safe || "draft"}.pdf`;
}

/** "2027-03" (product expiry month) → "03/27". Anything else passes through. */
export function expiryLabel(value: string | null | undefined): string {
  if (!value) return "";
  const match = /^(\d{4})-(\d{2})/.exec(value);
  return match ? `${match[2]}/${match[1]?.slice(2)}` : value;
}

/** "10" or "10+2" when free units are given. */
export function quantityLabel(quantity: number, free: number): string {
  return free > 0 ? `${quantity}+${free}` : String(quantity);
}

/** True when `status` is a cancelled bill. */
export function isCancelled(bill: Pick<Bill, "status">): boolean {
  return bill.status === "cancelled";
}
