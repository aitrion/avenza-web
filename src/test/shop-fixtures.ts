import type { Shop, ShopSummary } from "@/features/shops/schemas";

/** API-shaped fixtures for the M2 shop contract. */

export const SHOP_ID = "665f1c2a9b1e8a00aaaaaaaa";

export function makeShop(overrides: Partial<Shop> = {}): Shop {
  return {
    id: SHOP_ID,
    name: "Sharma General Store",
    slug: "sharma-general-store",
    ownerName: "Ravi Sharma",
    contact: { phone: "+919812345678", email: "shop@sharma.example" },
    gstin: "27ABCDE1234F1Z5",
    businessType: "Grocery and kirana",
    address: {
      line1: "12 MG Road",
      line2: null,
      city: "Pune",
      district: "Pune",
      state: "Maharashtra",
      pinCode: "411001",
    },
    location: null,
    validFrom: "2026-01-01",
    validTo: "2027-12-31",
    status: "active",
    isExpired: false,
    isAccessible: true,
    owner: {
      userId: null,
      name: "Ravi Sharma",
      email: "ravi@sharma.example",
      phone: null,
      invitationStatus: "pending",
    },
    settings: {
      tax: { gstRegistered: true, pricesIncludeTax: true, defaultTaxRateBps: 1800 },
      invoice: { prefix: "INV", footerNote: null, termsText: null, showGstBreakup: true },
      payment: {
        acceptCash: true,
        acceptUpi: false,
        acceptBankTransfer: false,
        upiId: null,
        upiName: null,
        hasQrImage: false,
        qrImageUrl: null,
        bank: null,
      },
    },
    marketplace: {
      visible: true,
      acceptsOrders: true,
      acceptsRequests: false,
      offersDelivery: false,
    },
    suspendedReason: null,
    createdAt: "2026-01-01T09:00:00Z",
    updatedAt: "2026-01-01T09:00:00Z",
    ...overrides,
  };
}

export function makeShopSummary(overrides: Partial<ShopSummary> = {}): ShopSummary {
  const shop = makeShop();
  return {
    id: shop.id,
    name: shop.name,
    ownerName: shop.ownerName,
    address: {
      city: shop.address.city,
      district: shop.address.district,
      state: shop.address.state,
      pinCode: shop.address.pinCode,
    },
    contact: shop.contact,
    status: shop.status,
    isExpired: shop.isExpired,
    validFrom: shop.validFrom,
    validTo: shop.validTo,
    owner: { name: shop.owner.name, email: shop.owner.email, invitationStatus: "pending" },
    createdAt: shop.createdAt,
    ...overrides,
  };
}

export function pageMeta(totalItems: number, page = 1, pageSize = 20) {
  return { page, pageSize, totalItems, totalPages: Math.max(1, Math.ceil(totalItems / pageSize)) };
}
