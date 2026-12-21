import { z } from "zod";

import { billSummarySchema } from "@/features/billing/schemas";

/*
 * Shop dashboards (M5 contract in avenza/V1_BUILD_SPEC.md). Sales count
 * completed bills only, by bill date in Asia/Kolkata. Every amount is integer
 * paise from the server; the client only formats it.
 */

function nullable<T extends z.ZodType>(schema: T) {
  return schema.nullish().transform((value) => value ?? null);
}

const paise = z.number().int();
const count = z.number().int();

/** One day of the sales chart: "YYYY-MM-DD", zero days included. */
export const dailySalesSchema = z.object({
  date: z.string(),
  salesPaise: paise,
  billCount: count,
});
export type DailySales = z.infer<typeof dailySalesSchema>;

export const ORDER_STATUSES = ["placed", "accepted", "preparing", "ready"] as const;
export type DashboardOrderStatus = (typeof ORDER_STATUSES)[number];

/** Filled in by M6; the shape is fixed now so the card is ready. */
export const recentOrderSchema = z.object({
  id: z.string(),
  orderNumber: z.string(),
  customerName: z.string(),
  status: z.string(),
  grandTotalPaise: paise,
  createdAt: z.string(),
});
export type RecentOrder = z.infer<typeof recentOrderSchema>;

export const lowStockItemSchema = z.object({
  productId: z.string(),
  name: z.string(),
  available: z.number(),
  lowStockThreshold: z.number(),
});
export type LowStockItem = z.infer<typeof lowStockItemSchema>;

export const topProductSchema = z.object({
  productId: z.string(),
  name: z.string(),
  quantity: z.number(),
  salesPaise: paise,
});
export type TopProduct = z.infer<typeof topProductSchema>;

export const topCustomerSchema = z.object({
  // Tolerated as null (a customer kept only as a bill snapshot); then there is no link.
  shopCustomerId: nullable(z.string()),
  name: z.string(),
  phone: nullable(z.string()),
  billCount: count,
  salesPaise: paise,
});
export type TopCustomer = z.infer<typeof topCustomerSchema>;

/** GET /shops/{shopId}/dashboard (report.view, owner). */
export const shopDashboardSchema = z.object({
  today: z.object({ salesPaise: paise, billCount: count, collectedPaise: paise }),
  yesterday: z.object({ salesPaise: paise }),
  week: z.object({ salesPaise: paise, billCount: count }),
  month: z.object({ salesPaise: paise, billCount: count }),
  lastMonthToDate: z.object({ salesPaise: paise }),
  allTime: z.object({ salesPaise: paise, billCount: count }),
  customers: z.object({ total: count, newThisMonth: count }),
  khata: z.object({ totalPendingPaise: paise, customersWithDue: count }),
  stock: z.object({
    products: count,
    totalUnits: z.number(),
    lowStockCount: count,
    outOfStockCount: count,
  }),
  lowStock: z.array(lowStockItemSchema),
  recentBills: z.array(billSummarySchema),
  orders: z.object({ placed: count, accepted: count, preparing: count, ready: count }),
  recentOrders: z.array(recentOrderSchema),
  daily: z.array(dailySalesSchema),
  topProducts: z.array(topProductSchema),
  topCustomers: z.array(topCustomerSchema),
});
export type ShopDashboard = z.infer<typeof shopDashboardSchema>;

/** GET /shops/{shopId}/dashboard/me (bill.create): the caller's own figures. */
export const myDashboardSchema = z.object({
  today: z.object({ salesPaise: paise, billCount: count }),
  month: z.object({ salesPaise: paise, billCount: count }),
  recentBills: z.array(billSummarySchema),
  daily: z.array(dailySalesSchema),
});
export type MyDashboard = z.infer<typeof myDashboardSchema>;

/**
 * Whole-number percentage change from `before` to `now`, or null when there is
 * nothing to compare with. Display only (a trend chip), never a stored figure.
 */
export function percentChange(now: number, before: number): number | null {
  if (before <= 0) return null;
  return Math.round(((now - before) / before) * 100);
}
