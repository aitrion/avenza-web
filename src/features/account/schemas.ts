import { z } from "zod";

import { billSchema, billSummarySchema } from "@/features/billing/schemas";

/*
 * The customer's own bills and khata across shops (M6 contract). Bills reach a
 * customer when a shop's customer record is linked to their account (D12);
 * khata is read-only for customers (D13).
 */

function nullable<T extends z.ZodType>(schema: T) {
  return schema.nullish().transform((value) => value ?? null);
}

/** GET /me/bills: BillSummary + the shop it is from. */
export const myBillSummarySchema = billSummarySchema.extend({
  shopId: z.string(),
  shopName: z.string(),
});
export type MyBillSummary = z.infer<typeof myBillSummarySchema>;

/**
 * GET /me/bills/{billId}: Bill + shopName. `shopId` is read when the API sends
 * it (it lets the page show the shop's UPI details for a due).
 */
export const myBillSchema = billSchema.extend({
  shopName: z.string(),
  shopId: nullable(z.string()),
});
export type MyBill = z.infer<typeof myBillSchema>;

export const myKhataShopSchema = z.object({
  shopId: z.string().min(1),
  shopName: z.string(),
  /** > 0: the customer owes this shop. */
  balancePaise: z.number().int(),
  lastEntryAt: nullable(z.string()),
});
export type MyKhataShop = z.infer<typeof myKhataShopSchema>;

/** GET /me/khata. */
export const myKhataSchema = z.object({
  totalPendingPaise: z.number().int(),
  shops: z.array(myKhataShopSchema),
});
export type MyKhata = z.infer<typeof myKhataSchema>;

export interface MyBillListParams {
  shopId: string;
  page: number;
  pageSize: number;
}
