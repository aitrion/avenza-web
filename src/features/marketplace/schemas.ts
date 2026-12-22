import { z } from "zod";

import { bankDetailsSchema, locationSchema } from "@/features/shops/schemas";

/*
 * Public marketplace (M6 contract in avenza/V1_BUILD_SPEC.md). Prices are the
 * server's paise; exact stock is never sent, only `inStock` / `lowStock`.
 * Objects strip unknown keys.
 */

function nullable<T extends z.ZodType>(schema: T) {
  return schema.nullish().transform((value) => value ?? null);
}

export const marketShopSchema = z.object({
  id: z.string().min(1),
  slug: z.string(),
  name: z.string(),
  businessType: nullable(z.string()),
  address: z.object({
    line1: z.string(),
    city: z.string(),
    district: z.string(),
    state: z.string(),
    pinCode: z.string(),
  }),
  location: locationSchema,
  phone: nullable(z.string()),
  acceptsOrders: z.boolean(),
  acceptsRequests: z.boolean(),
  offersDelivery: z.boolean(),
  productCount: z.number().int(),
});
export type MarketShop = z.infer<typeof marketShopSchema>;

export const shopCategorySchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  productCount: z.number().int(),
});
export type ShopCategory = z.infer<typeof shopCategorySchema>;

/** GET /marketplace/shops/{shopIdOrSlug}: the shop plus its categories with products. */
export const marketShopDetailSchema = marketShopSchema.extend({
  categories: z
    .array(shopCategorySchema)
    .optional()
    .transform((value) => value ?? []),
});
export type MarketShopDetail = z.infer<typeof marketShopDetailSchema>;

export const marketProductSchema = z.object({
  id: z.string().min(1),
  shopId: z.string(),
  name: z.string(),
  brand: nullable(z.string()),
  categoryName: nullable(z.string()),
  unit: z.string(),
  packSize: nullable(z.string()),
  sellingPricePaise: z.number().int(),
  mrpPaise: nullable(z.number().int()),
  inStock: z.boolean(),
  /** Five or fewer left. */
  lowStock: z.boolean(),
});
export type MarketProduct = z.infer<typeof marketProductSchema>;

export const productOfferSchema = z.object({
  shopId: z.string(),
  shopName: z.string(),
  city: z.string(),
  productId: z.string(),
  sellingPricePaise: z.number().int(),
  mrpPaise: nullable(z.number().int()),
  inStock: z.boolean(),
});
export type ProductOffer = z.infer<typeof productOfferSchema>;

/** One product across shops in a PIN code, offers cheapest first. */
export const comparedProductSchema = z.object({
  key: z.string(),
  name: z.string(),
  brand: nullable(z.string()),
  unit: z.string(),
  packSize: nullable(z.string()),
  minPricePaise: z.number().int(),
  maxPricePaise: z.number().int(),
  offers: z.array(productOfferSchema),
});
export type ComparedProduct = z.infer<typeof comparedProductSchema>;

export const marketCategorySchema = z.object({
  name: z.string(),
  productCount: z.number().int(),
  shopCount: z.number().int(),
});
export type MarketCategory = z.infer<typeof marketCategorySchema>;
export const marketCategoryListSchema = z.array(marketCategorySchema);

/**
 * GET /marketplace/shops/{shopId}/payment-options (Bearer): only the modes the
 * shop has switched on *and* filled in. Bank details reach signed-in customers only.
 */
export const paymentOptionsSchema = z.object({
  acceptCash: z.boolean(),
  acceptUpi: z.boolean(),
  acceptBankTransfer: z.boolean(),
  upiId: nullable(z.string()),
  upiName: nullable(z.string()),
  hasQrImage: z.boolean(),
  qrImageUrl: nullable(z.string()),
  bank: nullable(bankDetailsSchema),
});
export type PaymentOptions = z.infer<typeof paymentOptionsSchema>;

/* List parameters. */

export const PRODUCT_SORTS = ["name", "price", "-price"] as const;
export type ProductSort = (typeof PRODUCT_SORTS)[number];
export const PRODUCT_SORT_LABELS: Record<ProductSort, string> = {
  name: "Name (A–Z)",
  price: "Price: low to high",
  "-price": "Price: high to low",
};

export interface MarketShopListParams {
  pinCode: string;
  q: string;
  page: number;
  pageSize: number;
}

export interface ShopProductListParams {
  q: string;
  categoryId: string;
  inStock: boolean;
  sort: ProductSort;
  page: number;
  pageSize: number;
}

export interface ProductSearchParams {
  pinCode: string;
  q: string;
  categoryName: string;
  page: number;
  pageSize: number;
}

/* Display helpers. */

export type StockLevel = "in" | "low" | "out";

/** Public stock wording: never an exact count. */
export function stockLevel(product: Pick<MarketProduct, "inStock" | "lowStock">): StockLevel {
  if (!product.inStock) return "out";
  return product.lowStock ? "low" : "in";
}

export const STOCK_LABELS: Record<StockLevel, string> = {
  in: "In stock",
  low: "Only a few left",
  out: "Out of stock",
};

/** "500 g", "pack of 10" style size line: unit and pack size as the shop entered them. */
export function sizeLabel(product: { unit: string; packSize: string | null }): string {
  return product.packSize ? `${product.packSize} · ${product.unit}` : product.unit;
}

/** "Pune, Maharashtra 411001". */
export function shopPlace(address: MarketShop["address"]): string {
  return [address.city, `${address.state} ${address.pinCode}`.trim()].filter(Boolean).join(", ");
}
