import type { Category, Product } from "@/features/catalog/schemas";
import type { InventorySummary, StockMovement } from "@/features/inventory/schemas";

/** API-shaped fixtures for the M3 catalogue and inventory contract. */

export const PRODUCT_ID = "665f1c2a9b1e8a00eeeeeeee";
export const CATEGORY_ID = "665f1c2a9b1e8a00ffffffff";

/** Every M3 permission (an owner). */
export const OWNER_CATALOG_PERMISSIONS = [
  "shop.view",
  "catalog.view",
  "catalog.manage",
  "catalog.price.update",
  "catalog.cost.view",
  "inventory.view",
  "inventory.stock_in",
  "inventory.adjust",
];

/** D2 employee defaults that matter here: view only. */
export const EMPLOYEE_CATALOG_PERMISSIONS = ["shop.view", "catalog.view", "inventory.view"];

export function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: PRODUCT_ID,
    name: "Parle-G Biscuits",
    description: null,
    brand: "Parle",
    categoryId: CATEGORY_ID,
    categoryName: "Snacks",
    sku: "SKU-0001",
    barcode: "8901719100013",
    unit: "pcs",
    packSize: "250 g",
    sellingPricePaise: 2500,
    mrpPaise: 3000,
    purchasePricePaise: 2000,
    taxRateBps: 1800,
    hsnCode: "1905",
    batchNo: null,
    expiryDate: null,
    status: "active",
    marketplaceVisible: true,
    stock: { available: 40, reserved: 0, lowStockThreshold: 10, isLow: false, isOut: false },
    version: 3,
    createdAt: "2026-12-01T10:00:00Z",
    updatedAt: "2026-12-10T10:00:00Z",
    ...overrides,
  };
}

export function makeCategory(overrides: Partial<Category> = {}): Category {
  return {
    id: CATEGORY_ID,
    name: "Snacks",
    slug: "snacks",
    parentId: null,
    sortOrder: 10,
    status: "active",
    productCount: 4,
    ...overrides,
  };
}

export function makeMovement(overrides: Partial<StockMovement> = {}): StockMovement {
  return {
    id: "665f1c2a9b1e8a0011111111",
    productId: PRODUCT_ID,
    productName: "Parle-G Biscuits",
    type: "stock_in",
    availableDelta: 24,
    reservedDelta: 0,
    balanceAfter: 40,
    source: { type: "stock_in", id: null, label: null },
    reason: null,
    note: null,
    actorName: "Ravi Sharma",
    createdAt: "2026-12-10T10:00:00Z",
    ...overrides,
  };
}

export function makeSummary(overrides: Partial<InventorySummary> = {}): InventorySummary {
  return {
    products: 52,
    activeProducts: 50,
    totalUnits: 1840,
    lowStockCount: 4,
    outOfStockCount: 2,
    stockValuePaise: 12345600,
    ...overrides,
  };
}
