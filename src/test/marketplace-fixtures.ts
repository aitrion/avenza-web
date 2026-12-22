import type { MyBillSummary, MyKhata } from "@/features/account/schemas";
import type {
  ComparedProduct,
  MarketProduct,
  MarketShopDetail,
  PaymentOptions,
} from "@/features/marketplace/schemas";
import type { Order, OrderItem, OrderPreview } from "@/features/orders/schemas";

import { makeBillSummary } from "./billing-fixtures";
import { PRODUCT_ID } from "./catalog-fixtures";
import { SHOP_ID } from "./shop-fixtures";

/** API-shaped fixtures for the M6 marketplace, orders and customer account contract. */

export const ORDER_ID = "665f1c2a9b1e8a00e0e0e0e0";
export const SECOND_PRODUCT_ID = "665f1c2a9b1e8a0011112222";
export const OTHER_SHOP_ID = "665f1c2a9b1e8a00ffffffff";
export const CUSTOMER_USER_ID = "665f1c2a9b1e8a0012345678";

export function makeMarketShop(overrides: Partial<MarketShopDetail> = {}): MarketShopDetail {
  return {
    id: SHOP_ID,
    slug: "sharma-general-store",
    name: "Sharma General Store",
    businessType: "Grocery and kirana",
    address: {
      line1: "12 MG Road",
      city: "Pune",
      district: "Pune",
      state: "Maharashtra",
      pinCode: "411001",
    },
    location: null,
    phone: "+919812345678",
    acceptsOrders: true,
    acceptsRequests: true,
    offersDelivery: false,
    productCount: 42,
    categories: [
      { id: "665f1c2a9b1e8a0000000c01", name: "Biscuits", productCount: 12 },
      { id: "665f1c2a9b1e8a0000000c02", name: "Staples", productCount: 30 },
    ],
    ...overrides,
  };
}

export function makeMarketProduct(overrides: Partial<MarketProduct> = {}): MarketProduct {
  return {
    id: PRODUCT_ID,
    shopId: SHOP_ID,
    name: "Parle-G Biscuits",
    brand: "Parle",
    categoryName: "Biscuits",
    unit: "pcs",
    packSize: "250 g",
    sellingPricePaise: 2500,
    mrpPaise: 3000,
    inStock: true,
    lowStock: false,
    ...overrides,
  };
}

export function makeComparedProduct(overrides: Partial<ComparedProduct> = {}): ComparedProduct {
  return {
    key: "8901719110016",
    name: "Parle-G Biscuits",
    brand: "Parle",
    unit: "pcs",
    packSize: "250 g",
    minPricePaise: 2300,
    maxPricePaise: 2500,
    offers: [
      {
        shopId: OTHER_SHOP_ID,
        shopName: "Gupta Stores",
        city: "Pune",
        productId: SECOND_PRODUCT_ID,
        sellingPricePaise: 2300,
        mrpPaise: 3000,
        inStock: true,
      },
      {
        shopId: SHOP_ID,
        shopName: "Sharma General Store",
        city: "Pune",
        productId: PRODUCT_ID,
        sellingPricePaise: 2500,
        mrpPaise: 3000,
        inStock: false,
      },
    ],
    ...overrides,
  };
}

export function makePaymentOptions(overrides: Partial<PaymentOptions> = {}): PaymentOptions {
  return {
    acceptCash: true,
    acceptUpi: true,
    acceptBankTransfer: true,
    upiId: "sharma.store@okaxis",
    upiName: "Sharma General Store",
    hasQrImage: false,
    qrImageUrl: null,
    bank: {
      accountName: "Sharma General Store",
      accountNumber: "123456789012",
      ifsc: "HDFC0001234",
      bankName: "HDFC Bank",
      branch: "MG Road",
    },
    ...overrides,
  };
}

export function makeOrderItem(overrides: Partial<OrderItem> = {}): OrderItem {
  return {
    productId: PRODUCT_ID,
    name: "Parle-G Biscuits",
    unit: "pcs",
    packSize: "250 g",
    quantity: 2,
    unitPricePaise: 2500,
    taxRateBps: 1800,
    totalPaise: 5000,
    ...overrides,
  };
}

export function makeOrderPreview(overrides: Partial<OrderPreview> = {}): OrderPreview {
  return {
    shopId: SHOP_ID,
    fulfilment: "pickup",
    items: [makeOrderItem()],
    totals: { subtotalPaise: 5000, taxPaise: 900, grandTotalPaise: 5900 },
    ...overrides,
  };
}

export function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: ORDER_ID,
    orderNumber: "ORD-000042",
    shopId: SHOP_ID,
    shopName: "Sharma General Store",
    customer: {
      userId: CUSTOMER_USER_ID,
      name: "Asha Verma",
      phone: "+919876543210",
      email: "asha@example.com",
    },
    fulfilment: "pickup",
    deliveryAddress: null,
    items: [makeOrderItem()],
    totals: { subtotalPaise: 5000, taxPaise: 900, grandTotalPaise: 5900 },
    payment: {
      mode: "upi",
      status: "pending",
      reference: null,
      method: null,
      confirmedAt: null,
      confirmedByName: null,
      paidAt: null,
    },
    status: "placed",
    statusHistory: [{ status: "placed", at: "2026-12-21T05:00:00Z", byName: null, note: null }],
    note: null,
    reservationExpiresAt: "2026-12-22T05:00:00Z",
    billId: null,
    createdAt: "2026-12-21T05:00:00Z",
    updatedAt: "2026-12-21T05:00:00Z",
    ...overrides,
  };
}

export function makeMyBillSummary(overrides: Partial<MyBillSummary> = {}): MyBillSummary {
  return {
    ...makeBillSummary(),
    shopId: SHOP_ID,
    shopName: "Sharma General Store",
    ...overrides,
  };
}

export function makeMyKhata(overrides: Partial<MyKhata> = {}): MyKhata {
  return {
    totalPendingPaise: 120000,
    shops: [
      {
        shopId: SHOP_ID,
        shopName: "Sharma General Store",
        balancePaise: 120000,
        lastEntryAt: "2026-12-18T10:00:00Z",
      },
      {
        shopId: OTHER_SHOP_ID,
        shopName: "Gupta Stores",
        balancePaise: 0,
        lastEntryAt: "2026-11-02T10:00:00Z",
      },
    ],
    ...overrides,
  };
}
