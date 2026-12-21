import { z } from "zod";

/*
 * Shop reports (M5 contract in avenza/V1_BUILD_SPEC.md). Every report is
 * report.view, takes `?from&to` (inclusive "YYYY-MM-DD", Asia/Kolkata, at most
 * 366 days; khata ignores them) and answers `{ data: { rows, totals } }`.
 * Amounts are integer paise from the server; the client never adds them up.
 */

function nullable<T extends z.ZodType>(schema: T) {
  return schema.nullish().transform((value) => value ?? null);
}

const paise = z.number().int();
const count = z.number().int();
const quantity = z.number();

export const REPORT_KINDS = [
  "sales",
  "products",
  "employees",
  "payments",
  "tax",
  "inventory",
  "khata",
] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];

export const REPORT_LABELS: Record<ReportKind, string> = {
  sales: "Sales",
  products: "Products",
  employees: "Employees",
  payments: "Payments",
  tax: "GST / Tax",
  inventory: "Inventory",
  khata: "Khata",
};

export const SALES_GROUPS = ["day", "month"] as const;
export type SalesGroup = (typeof SALES_GROUPS)[number];

/* Sales: one row per day ("YYYY-MM-DD") or month ("YYYY-MM"), zero periods included. */
const salesFigures = {
  billCount: count,
  grossPaise: paise,
  discountPaise: paise,
  taxPaise: paise,
  netPaise: paise,
  paidPaise: paise,
  duePaise: paise,
};
export const salesReportSchema = z.object({
  rows: z.array(z.object({ period: z.string(), ...salesFigures })),
  totals: z.object(salesFigures),
});
export type SalesReport = z.infer<typeof salesReportSchema>;
export type SalesRow = SalesReport["rows"][number];

/* Products: sorted by salesPaise; cost and profit are null without catalog.cost.view. */
const productFigures = {
  quantity,
  freeQuantity: quantity,
  salesPaise: paise,
  taxPaise: paise,
  costPaise: nullable(paise),
  profitPaise: nullable(paise),
};
export const productsReportSchema = z.object({
  rows: z.array(
    z.object({
      productId: z.string(),
      name: z.string(),
      sku: z.string(),
      categoryName: nullable(z.string()),
      ...productFigures,
    }),
  ),
  totals: z.object(productFigures),
});
export type ProductsReport = z.infer<typeof productsReportSchema>;
export type ProductsRow = ProductsReport["rows"][number];

const employeeFigures = {
  billCount: count,
  salesPaise: paise,
  avgBillPaise: paise,
  cancelledCount: count,
};
export const employeesReportSchema = z.object({
  rows: z.array(z.object({ userId: z.string(), name: z.string(), ...employeeFigures })),
  totals: z.object(employeeFigures),
});
export type EmployeesReport = z.infer<typeof employeesReportSchema>;
export type EmployeesRow = EmployeesReport["rows"][number];

export const paymentsReportSchema = z.object({
  byMethod: z.array(
    z.object({ method: z.string(), billCount: count, collectedAtBillPaise: paise }),
  ),
  khataCollections: z.array(z.object({ method: z.string(), amountPaise: paise })),
  totals: z.object({
    billedPaise: paise,
    collectedAtBillPaise: paise,
    khataCollectedPaise: paise,
    outstandingCreatedPaise: paise,
  }),
});
export type PaymentsReport = z.infer<typeof paymentsReportSchema>;

/* GST rate-wise summary. */
const taxFigures = {
  taxablePaise: paise,
  cgstPaise: paise,
  sgstPaise: paise,
  taxPaise: paise,
};
export const taxReportSchema = z.object({
  rows: z.array(z.object({ rateBps: z.number().int(), ...taxFigures })),
  totals: z.object(taxFigures),
});
export type TaxReport = z.infer<typeof taxReportSchema>;
export type TaxRow = TaxReport["rows"][number];

export const STOCK_STATES = ["ok", "low", "out"] as const;
export type StockState = (typeof STOCK_STATES)[number];

/* Inventory: in/out are stock movements within the period; values null without cost access. */
export const inventoryReportSchema = z.object({
  rows: z.array(
    z.object({
      productId: z.string(),
      name: z.string(),
      sku: z.string(),
      categoryName: nullable(z.string()),
      available: quantity,
      lowStockThreshold: quantity,
      state: z.union([z.enum(STOCK_STATES), z.string()]),
      inQuantity: quantity,
      outQuantity: quantity,
      purchasePricePaise: nullable(paise),
      stockValuePaise: nullable(paise),
    }),
  ),
  totals: z.object({
    products: count,
    totalUnits: quantity,
    stockValuePaise: nullable(paise),
    lowStockCount: count,
    outOfStockCount: count,
  }),
});
export type InventoryReport = z.infer<typeof inventoryReportSchema>;
export type InventoryRow = InventoryReport["rows"][number];

/* Khata: balances as of now; from/to are ignored. */
export const khataReportSchema = z.object({
  rows: z.array(
    z.object({
      shopCustomerId: z.string(),
      name: z.string(),
      phone: nullable(z.string()),
      balancePaise: paise,
      lastPaymentAt: nullable(z.string()),
      oldestDueDate: nullable(z.string()),
    }),
  ),
  totals: z.object({ totalPendingPaise: paise, customersWithDue: count }),
});
export type KhataReport = z.infer<typeof khataReportSchema>;
export type KhataRow = KhataReport["rows"][number];

export const REPORT_SCHEMAS = {
  sales: salesReportSchema,
  products: productsReportSchema,
  employees: employeesReportSchema,
  payments: paymentsReportSchema,
  tax: taxReportSchema,
  inventory: inventoryReportSchema,
  khata: khataReportSchema,
} as const satisfies Record<ReportKind, z.ZodType>;

export type ReportData<K extends ReportKind> = z.output<(typeof REPORT_SCHEMAS)[K]>;

/** What a report request sends. `groupBy` applies to sales only; khata ignores the range. */
export interface ReportQuery {
  from: string;
  to: string;
  groupBy?: SalesGroup;
}

/** True for the report that ignores from/to. */
export function ignoresRange(kind: ReportKind): boolean {
  return kind === "khata";
}

/** The query params actually sent for a report (without `format`). */
export function reportParams(kind: ReportKind, query: ReportQuery): Record<string, string> {
  if (ignoresRange(kind)) return {};
  return {
    from: query.from,
    to: query.to,
    ...(kind === "sales" ? { groupBy: query.groupBy ?? "day" } : {}),
  };
}

/** The contract's CSV filename, used when the server sends no Content-Disposition. */
export function fallbackCsvName(kind: ReportKind, query: ReportQuery, today: string): string {
  return ignoresRange(kind)
    ? `avenza-${kind}-${today}.csv`
    : `avenza-${kind}-${query.from}-to-${query.to}.csv`;
}
