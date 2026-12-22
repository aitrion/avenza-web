import type { MyDashboard, ShopDashboard } from "@/features/dashboard/schemas";
import type {
  EmployeesReport,
  InventoryReport,
  KhataReport,
  PaymentsReport,
  ProductsReport,
  SalesReport,
  TaxReport,
} from "@/features/reports/schemas";

import { CUSTOMER_ID, EMPLOYEE_USER_ID, makeBillSummary } from "./billing-fixtures";
import { PRODUCT_ID } from "./catalog-fixtures";

/** API-shaped fixtures for the M5 dashboards and reports contract. */

/** `count` consecutive days ending on `last`, with sales only on the last day. */
export function makeDaily(last: string, count: number, lastSalesPaise = 125000, lastBills = 4) {
  const end = Date.parse(`${last}T00:00:00Z`);
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(end - (count - 1 - index) * 86_400_000).toISOString().slice(0, 10);
    const isLast = index === count - 1;
    return {
      date,
      salesPaise: isLast ? lastSalesPaise : 0,
      billCount: isLast ? lastBills : 0,
    };
  });
}

export function makeShopDashboard(overrides: Partial<ShopDashboard> = {}): ShopDashboard {
  return {
    today: { salesPaise: 125000, billCount: 4, collectedPaise: 98000 },
    yesterday: { salesPaise: 100000 },
    week: { salesPaise: 450000, billCount: 15 },
    month: { salesPaise: 1320000, billCount: 52 },
    lastMonthToDate: { salesPaise: 1200000 },
    allTime: { salesPaise: 9876500, billCount: 410 },
    customers: { total: 87, newThisMonth: 6 },
    khata: { totalPendingPaise: 345000, customersWithDue: 9 },
    stock: { products: 120, totalUnits: 2400, lowStockCount: 4, outOfStockCount: 2 },
    lowStock: [
      { productId: PRODUCT_ID, name: "Parle-G Biscuits", available: 3, lowStockThreshold: 10 },
      {
        productId: "665f1c2a9b1e8a00eeeeeee1",
        name: "Tata Salt",
        available: 0,
        lowStockThreshold: 5,
      },
    ],
    recentBills: [makeBillSummary({ grandTotalPaise: 41000 })],
    orders: { placed: 0, accepted: 0, preparing: 0, ready: 0 },
    recentOrders: [],
    daily: makeDaily("2026-12-21", 30),
    topProducts: [
      { productId: PRODUCT_ID, name: "Parle-G Biscuits", quantity: 140, salesPaise: 350000 },
    ],
    topCustomers: [
      {
        shopCustomerId: CUSTOMER_ID,
        name: "Meena Gupta",
        phone: "+919811122233",
        billCount: 7,
        salesPaise: 210000,
      },
    ],
    ...overrides,
  };
}

export function makeMyDashboard(overrides: Partial<MyDashboard> = {}): MyDashboard {
  return {
    today: { salesPaise: 64000, billCount: 3 },
    month: { salesPaise: 780000, billCount: 31 },
    recentBills: [makeBillSummary({ invoiceNumber: "INV/2026-27/00077" })],
    daily: makeDaily("2026-12-21", 14, 64000, 3),
    ...overrides,
  };
}

export function makeSalesReport(): SalesReport {
  const row = (period: string, billCount: number, netPaise: number) => ({
    period,
    billCount,
    grossPaise: netPaise,
    discountPaise: 0,
    taxPaise: Math.round(netPaise / 10),
    netPaise,
    paidPaise: netPaise,
    duePaise: 0,
  });
  return {
    rows: [row("2026-12-01", 2, 40900), row("2026-12-02", 0, 0), row("2026-12-03", 3, 60000)],
    totals: {
      billCount: 5,
      grossPaise: 100900,
      discountPaise: 0,
      taxPaise: 10090,
      netPaise: 100900,
      paidPaise: 100900,
      duePaise: 0,
    },
  };
}

export function makeProductsReport(withCost = true): ProductsReport {
  return {
    rows: [
      {
        productId: PRODUCT_ID,
        name: "Parle-G Biscuits",
        sku: "SKU-0001",
        categoryName: "Snacks",
        quantity: 20,
        freeQuantity: 2,
        salesPaise: 50000,
        taxPaise: 7627,
        costPaise: withCost ? 40000 : null,
        profitPaise: withCost ? 10000 : null,
      },
    ],
    totals: {
      quantity: 20,
      freeQuantity: 2,
      salesPaise: 50000,
      taxPaise: 7627,
      costPaise: withCost ? 40000 : null,
      profitPaise: withCost ? 10000 : null,
    },
  };
}

export function makeEmployeesReport(): EmployeesReport {
  return {
    rows: [
      {
        userId: EMPLOYEE_USER_ID,
        name: "Ravi Sharma",
        billCount: 12,
        salesPaise: 240000,
        avgBillPaise: 20000,
        cancelledCount: 1,
      },
    ],
    totals: { billCount: 12, salesPaise: 240000, avgBillPaise: 20000, cancelledCount: 1 },
  };
}

export function makePaymentsReport(): PaymentsReport {
  return {
    byMethod: [
      { method: "cash", billCount: 8, collectedAtBillPaise: 150000 },
      { method: "upi", billCount: 4, collectedAtBillPaise: 70000 },
    ],
    khataCollections: [{ method: "cash", amountPaise: 30000 }],
    totals: {
      billedPaise: 240000,
      collectedAtBillPaise: 220000,
      khataCollectedPaise: 30000,
      outstandingCreatedPaise: 20000,
    },
  };
}

export function makeTaxReport(): TaxReport {
  return {
    rows: [
      { rateBps: 500, taxablePaise: 100000, cgstPaise: 2500, sgstPaise: 2500, taxPaise: 5000 },
      { rateBps: 1800, taxablePaise: 50000, cgstPaise: 4500, sgstPaise: 4500, taxPaise: 9000 },
    ],
    totals: { taxablePaise: 150000, cgstPaise: 7000, sgstPaise: 7000, taxPaise: 14000 },
  };
}

export function makeInventoryReport(withCost = true): InventoryReport {
  return {
    rows: [
      {
        productId: PRODUCT_ID,
        name: "Parle-G Biscuits",
        sku: "SKU-0001",
        categoryName: "Snacks",
        available: 3,
        lowStockThreshold: 10,
        state: "low",
        inQuantity: 24,
        outQuantity: 21,
        purchasePricePaise: withCost ? 2000 : null,
        stockValuePaise: withCost ? 6000 : null,
      },
    ],
    totals: {
      products: 1,
      totalUnits: 3,
      stockValuePaise: withCost ? 6000 : null,
      lowStockCount: 1,
      outOfStockCount: 0,
    },
  };
}

export function makeKhataReport(): KhataReport {
  return {
    rows: [
      {
        shopCustomerId: CUSTOMER_ID,
        name: "Meena Gupta",
        phone: "+919811122233",
        balancePaise: 120000,
        lastPaymentAt: "2026-12-20T10:00:00Z",
        oldestDueDate: "2026-11-02",
      },
    ],
    totals: { totalPendingPaise: 120000, customersWithDue: 1 },
  };
}

/** Owner and employee permission sets (D2) for M5. */
export const OWNER_M5_PERMISSIONS = [
  "shop.view",
  "catalog.view",
  "catalog.cost.view",
  "inventory.view",
  "bill.create",
  "bill.view_own",
  "bill.view_all",
  "customer.view",
  "khata.view",
  "staff.view",
  "report.view",
  "order.view",
];
export const EMPLOYEE_M5_PERMISSIONS = [
  "shop.view",
  "catalog.view",
  "inventory.view",
  "bill.create",
  "bill.view_own",
  "customer.view",
  "customer.create",
  "khata.view",
];
