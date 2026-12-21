import type {
  Bill,
  BillItem,
  BillPreview,
  BillSummary,
  CreateBillBody,
} from "@/features/billing/schemas";
import type { ShopCustomer } from "@/features/customers/schemas";
import type { KhataAccount, KhataEntry } from "@/features/khata/schemas";

import { PRODUCT_ID } from "./catalog-fixtures";

/** API-shaped fixtures for the M4 customers, bills and khata contract. */

export const BILL_ID = "665f1c2a9b1e8a00bbbbbbbb";
export const CUSTOMER_ID = "665f1c2a9b1e8a00cccccccc";
export const ENTRY_ID = "665f1c2a9b1e8a00dddddddd";
export const EMPLOYEE_USER_ID = "665f1c2a9b1e8a0012340000";

/** D2 employee defaults relevant to M4. */
export const EMPLOYEE_BILLING_PERMISSIONS = [
  "shop.view",
  "catalog.view",
  "inventory.view",
  "bill.create",
  "bill.view_own",
  "customer.view",
  "customer.create",
  "khata.view",
];

/** An owner: every M4 permission. */
export const OWNER_BILLING_PERMISSIONS = [
  ...EMPLOYEE_BILLING_PERMISSIONS,
  "bill.view_all",
  "bill.discount",
  "bill.cancel",
  "customer.manage",
  "khata.manage",
  "staff.view",
];

export function makeShopCustomer(overrides: Partial<ShopCustomer> = {}): ShopCustomer {
  return {
    id: CUSTOMER_ID,
    name: "Meena Gupta",
    phone: "+919811122233",
    email: null,
    address: "4 Station Road, Pune",
    gstin: null,
    notes: null,
    hasAvenzaAccount: true,
    stats: { billCount: 3, totalBilledPaise: 450000, lastPurchaseAt: "2026-12-18T10:00:00Z" },
    khataBalancePaise: 120000,
    createdAt: "2026-11-01T10:00:00Z",
    updatedAt: "2026-12-18T10:00:00Z",
    ...overrides,
  };
}

export function makeBillItem(overrides: Partial<BillItem> = {}): BillItem {
  return {
    productId: PRODUCT_ID,
    name: "Parle-G Biscuits",
    sku: "SKU-0001",
    hsnCode: "1905",
    unit: "pcs",
    batchNo: null,
    expiryDate: null,
    quantity: 2,
    freeQuantity: 0,
    unitPricePaise: 2500,
    mrpPaise: 3000,
    discountPaise: 0,
    taxRateBps: 1800,
    taxablePaise: 4237,
    taxPaise: 763,
    cgstPaise: 382,
    sgstPaise: 381,
    totalPaise: 5000,
    ...overrides,
  };
}

export function makeBill(overrides: Partial<Bill> = {}): Bill {
  return {
    id: BILL_ID,
    invoiceNumber: "INV/2026-27/00042",
    financialYear: "2026-27",
    billDate: "2026-12-21",
    status: "completed",
    customer: {
      shopCustomerId: CUSTOMER_ID,
      name: "Meena Gupta",
      phone: "+919811122233",
      address: null,
      gstin: null,
    },
    items: [makeBillItem()],
    totals: {
      subtotalPaise: 5000,
      discountPaise: 0,
      taxablePaise: 4237,
      taxPaise: 763,
      cgstPaise: 382,
      sgstPaise: 381,
      roundOffPaise: 0,
      grandTotalPaise: 5000,
    },
    taxBreakdown: [
      { rateBps: 1800, taxablePaise: 4237, cgstPaise: 382, sgstPaise: 381, taxPaise: 763 },
    ],
    discount: null,
    payment: { method: "cash", paidPaise: 5000, duePaise: 0, status: "paid", reference: null },
    seller: {
      name: "Sharma General Store",
      address: {
        line1: "12 MG Road",
        line2: null,
        city: "Pune",
        district: "Pune",
        state: "Maharashtra",
        pinCode: "411001",
      },
      phone: "+919812345678",
      email: null,
      gstin: "27ABCDE1234F1Z5",
      invoice: {
        footerNote: null,
        termsText: "Goods once sold are not taken back.",
        showGstBreakup: true,
      },
    },
    createdBy: { userId: EMPLOYEE_USER_ID, name: "Ravi Sharma" },
    notes: null,
    cancelledBy: null,
    cancelReason: null,
    cancelledAt: null,
    orderId: null,
    createdAt: "2026-12-21T05:00:00Z",
    ...overrides,
  };
}

export function makeBillSummary(overrides: Partial<BillSummary> = {}): BillSummary {
  return {
    id: BILL_ID,
    invoiceNumber: "INV/2026-27/00042",
    billDate: "2026-12-21",
    status: "completed",
    customer: { name: "Meena Gupta", phone: "+919811122233" },
    itemCount: 1,
    grandTotalPaise: 5000,
    payment: { method: "cash", paidPaise: 5000, duePaise: 0, status: "paid" },
    createdBy: { userId: EMPLOYEE_USER_ID, name: "Ravi Sharma" },
    createdAt: "2026-12-21T05:00:00Z",
    ...overrides,
  };
}

/**
 * A preview for a request body: ₹25.00 per unit, tax included, so the grand
 * total is easy to assert. The real numbers always come from the server.
 */
export function previewFor(body: CreateBillBody, unitPricePaise = 2500): BillPreview {
  const items = body.items.map((item) =>
    makeBillItem({
      productId: item.productId,
      quantity: item.quantity,
      freeQuantity: item.freeQuantity ?? 0,
      unitPricePaise: item.unitPricePaise ?? unitPricePaise,
      totalPaise: (item.unitPricePaise ?? unitPricePaise) * item.quantity,
    }),
  );
  const total = items.reduce((sum, item) => sum + item.totalPaise, 0);
  return {
    items,
    totals: {
      subtotalPaise: total,
      discountPaise: 0,
      taxablePaise: total,
      taxPaise: 0,
      cgstPaise: 0,
      sgstPaise: 0,
      roundOffPaise: 0,
      grandTotalPaise: total,
    },
    taxBreakdown: [],
    discount: null,
  };
}

export function makeKhataEntry(overrides: Partial<KhataEntry> = {}): KhataEntry {
  return {
    id: ENTRY_ID,
    shopCustomerId: CUSTOMER_ID,
    type: "payment",
    amountPaise: 50000,
    method: "cash",
    billId: null,
    invoiceNumber: null,
    note: null,
    entryDate: "2026-12-20",
    createdBy: { name: "Ravi Sharma" },
    balanceAfterPaise: 120000,
    reversedEntryId: null,
    createdAt: "2026-12-20T10:00:00Z",
    ...overrides,
  };
}

export function makeKhataAccount(overrides: Partial<KhataAccount> = {}): KhataAccount {
  return {
    shopCustomerId: CUSTOMER_ID,
    customerName: "Meena Gupta",
    phone: "+919811122233",
    balancePaise: 120000,
    totalDebitPaise: 170000,
    totalPaidPaise: 50000,
    lastEntryAt: "2026-12-20T10:00:00Z",
    ...overrides,
  };
}
