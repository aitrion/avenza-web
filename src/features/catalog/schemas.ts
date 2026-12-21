import { z } from "zod";

import { bpsToPercent, percentToBps } from "@/lib/constants/gst";
import { paiseToRupeesInput, rupeesToPaise } from "@/lib/format/money";

/* Categories and products (M3 contract in avenza/V1_BUILD_SPEC.md). */

function nullable<T extends z.ZodType>(schema: T) {
  return schema.nullish().transform((value) => value ?? null);
}

/* -------------------------------------------------------------------------- */
/* Categories.                                                                */
/* -------------------------------------------------------------------------- */

export const categoryStatusSchema = z.enum(["active", "archived"]);
export type CategoryStatus = z.infer<typeof categoryStatusSchema>;

export const categorySchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  slug: z.string(),
  parentId: nullable(z.string()),
  sortOrder: z.number().int(),
  status: categoryStatusSchema,
  productCount: z.number().int(),
});
export type Category = z.infer<typeof categorySchema>;
export const categoryListSchema = z.array(categorySchema);

export const CATEGORY_STATUS_FILTERS = ["active", "archived", "all"] as const;
export type CategoryStatusFilter = (typeof CATEGORY_STATUS_FILTERS)[number];

export interface CreateCategoryBody {
  name: string;
  parentId?: string;
  sortOrder?: number;
}

export interface UpdateCategoryBody {
  name?: string;
  sortOrder?: number;
  status?: CategoryStatus;
}

/** Categories in display order: sortOrder, then name. */
export function sortCategories(list: readonly Category[]): Category[] {
  return [...list].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "en-IN"),
  );
}

/**
 * The sortOrder writes that move `categoryId` one place up or down. The list is
 * renumbered 10, 20, 30… so categories that all start at 0 still reorder; only
 * categories whose number changes are returned.
 */
export function reorderCategories(
  list: readonly Category[],
  categoryId: string,
  direction: "up" | "down",
): { id: string; sortOrder: number }[] {
  const ordered = sortCategories(list);
  const index = ordered.findIndex((category) => category.id === categoryId);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= ordered.length) return [];
  const moved = [...ordered];
  const [item] = moved.splice(index, 1);
  if (!item) return [];
  moved.splice(target, 0, item);
  return moved.flatMap((category, position) => {
    const sortOrder = (position + 1) * 10;
    return category.sortOrder === sortOrder ? [] : [{ id: category.id, sortOrder }];
  });
}

export const categoryNameSchema = z
  .string()
  .trim()
  .min(2, "Enter a category name (at least 2 characters).")
  .max(60, "Use at most 60 characters.");

/* -------------------------------------------------------------------------- */
/* Products.                                                                  */
/* -------------------------------------------------------------------------- */

export const PRODUCT_UNITS = [
  "pcs",
  "box",
  "strip",
  "pack",
  "dozen",
  "kg",
  "g",
  "l",
  "ml",
] as const;
export const productUnitSchema = z.enum(PRODUCT_UNITS);
export type ProductUnit = z.infer<typeof productUnitSchema>;

export const PRODUCT_UNIT_LABELS: Record<ProductUnit, string> = {
  pcs: "Pieces (pcs)",
  box: "Box",
  strip: "Strip",
  pack: "Pack",
  dozen: "Dozen",
  kg: "Kilogram (kg)",
  g: "Gram (g)",
  l: "Litre (l)",
  ml: "Millilitre (ml)",
};

export const stockSchema = z.object({
  available: z.number().int(),
  reserved: z.number().int(),
  lowStockThreshold: z.number().int(),
  isLow: z.boolean(),
  isOut: z.boolean(),
});
export type Stock = z.infer<typeof stockSchema>;

export const productStatusSchema = z.enum(["active", "inactive"]);
export type ProductStatus = z.infer<typeof productStatusSchema>;

const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);

export const productSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  description: nullable(z.string()),
  brand: nullable(z.string()),
  categoryId: nullable(z.string()),
  categoryName: nullable(z.string()),
  sku: z.string(),
  barcode: nullable(z.string()),
  unit: productUnitSchema,
  packSize: nullable(z.string()),
  sellingPricePaise: z.number().int(),
  mrpPaise: nullable(z.number().int()),
  /** Null unless the caller has catalog.cost.view. */
  purchasePricePaise: nullable(z.number().int()),
  taxRateBps: z.number().int(),
  hsnCode: nullable(z.string()),
  batchNo: nullable(z.string()),
  expiryDate: nullable(monthSchema),
  status: productStatusSchema,
  marketplaceVisible: z.boolean(),
  stock: stockSchema,
  /** Optimistic concurrency: sent back on PATCH; a stale one gets 409 conflict. */
  version: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Product = z.infer<typeof productSchema>;

/** "in" | "low" | "out" for badges and filters. */
export type StockLevel = "in" | "low" | "out";
export function stockLevel(stock: Pick<Stock, "isLow" | "isOut">): StockLevel {
  if (stock.isOut) return "out";
  if (stock.isLow) return "low";
  return "in";
}

/* List parameters (GET /shops/{shopId}/products). */

export const PRODUCT_STATUS_FILTERS = ["active", "inactive", "all"] as const;
export type ProductStatusFilter = (typeof PRODUCT_STATUS_FILTERS)[number];

export const PRODUCT_STOCK_FILTERS = ["all", "in", "low", "out"] as const;
export type ProductStockFilter = (typeof PRODUCT_STOCK_FILTERS)[number];

export const PRODUCT_SORTS = ["name", "-updatedAt", "stock", "sellingPrice"] as const;
export type ProductSort = (typeof PRODUCT_SORTS)[number];

export const PRODUCT_SORT_LABELS: Record<ProductSort, string> = {
  name: "Name (A–Z)",
  "-updatedAt": "Recently updated",
  stock: "Stock (lowest first)",
  sellingPrice: "Price (lowest first)",
};

export interface ProductListParams {
  q: string;
  categoryId: string;
  status: ProductStatusFilter;
  stock: ProductStockFilter;
  sort: ProductSort;
  page: number;
  pageSize: number;
}

/* Request bodies. */

/** POST /shops/{shopId}/products. Optional fields are left out when blank. */
export interface CreateProductBody {
  name: string;
  description?: string;
  brand?: string;
  categoryId?: string;
  /** Blank: the server generates one. */
  sku?: string;
  barcode?: string;
  unit: ProductUnit;
  packSize?: string;
  sellingPricePaise: number;
  mrpPaise?: number;
  purchasePricePaise?: number;
  taxRateBps: number;
  hsnCode?: string;
  batchNo?: string;
  expiryDate?: string;
  marketplaceVisible: boolean;
  openingStock?: number;
  lowStockThreshold?: number;
}

/** PATCH /shops/{shopId}/products/{productId}: only edited fields, `null` clears, plus `version`. */
export interface UpdateProductBody {
  version: number;
  name?: string;
  description?: string | null;
  brand?: string | null;
  categoryId?: string | null;
  sku?: string;
  barcode?: string | null;
  unit?: ProductUnit;
  packSize?: string | null;
  sellingPricePaise?: number;
  mrpPaise?: number | null;
  purchasePricePaise?: number | null;
  taxRateBps?: number;
  hsnCode?: string | null;
  batchNo?: string | null;
  expiryDate?: string | null;
  marketplaceVisible?: boolean;
  lowStockThreshold?: number;
}

/** Fields that need catalog.price.update on an existing product. */
export const PRICE_FIELDS = [
  "sellingPricePaise",
  "mrpPaise",
  "purchasePricePaise",
  "taxRateBps",
] as const satisfies readonly (keyof UpdateProductBody)[];

/* -------------------------------------------------------------------------- */
/* Product form. Money is typed in rupees and leaves the schema as paise.     */
/* -------------------------------------------------------------------------- */

const MONEY_MESSAGE = "Enter an amount like 120 or 120.50.";

/** Trimmed text; "" becomes null. */
function optionalText(max: number) {
  return z
    .string()
    .trim()
    .max(max, `Use at most ${max} characters.`)
    .transform((value) => (value === "" ? null : value));
}

/** SKU and barcode: printable characters without spaces; "" becomes null. */
function optionalCode(label: string) {
  return z
    .string()
    .trim()
    .max(64, "Use at most 64 characters.")
    .refine((value) => value === "" || /^[\x21-\x7E]+$/.test(value), {
      message: `Use letters, numbers and symbols for the ${label}, without spaces.`,
    })
    .transform((value) => (value === "" ? null : value));
}

const requiredMoney = (emptyMessage: string) =>
  z
    .string()
    .trim()
    .min(1, emptyMessage)
    .refine((value) => rupeesToPaise(value) !== null, MONEY_MESSAGE)
    .transform((value) => rupeesToPaise(value) ?? 0);

/** "" → null, otherwise paise. */
export const optionalMoneySchema = z
  .string()
  .trim()
  .refine((value) => value === "" || rupeesToPaise(value) !== null, MONEY_MESSAGE)
  .transform((value) => (value === "" ? null : rupeesToPaise(value)));

/** A whole number ≥ 0; "" → null. */
function optionalCount(message: string) {
  return z
    .string()
    .trim()
    .refine((value) => value === "" || /^\d{1,9}$/.test(value), message)
    .transform((value) => (value === "" ? null : Number(value)));
}

export function productFormSchema(mode: "create" | "edit") {
  return z
    .object({
      name: z
        .string()
        .trim()
        .min(2, "Enter the product name (at least 2 characters).")
        .max(200, "Use at most 200 characters."),
      brand: optionalText(100),
      categoryId: z.string().transform((value) => (value === "" ? null : value)),
      sku: optionalCode("SKU"),
      barcode: optionalCode("barcode"),
      unit: productUnitSchema,
      packSize: optionalText(50),
      sellingPrice: requiredMoney("Enter the selling price.").refine(
        (paise) => paise > 0,
        "The selling price must be more than ₹0.",
      ),
      mrp: optionalMoneySchema,
      purchasePrice: optionalMoneySchema,
      taxRate: z
        .string()
        .regex(/^\d{1,2}(\.\d{1,2})?$/, "Choose a GST rate.")
        .transform((value) => percentToBps(Number(value))),
      hsnCode: z
        .string()
        .trim()
        .refine(
          (value) => value === "" || /^\d{4,8}$/.test(value),
          "An HSN code has 4 to 8 digits.",
        )
        .transform((value) => (value === "" ? null : value)),
      batchNo: optionalText(50),
      expiryDate: z
        .string()
        .refine((value) => value === "" || monthSchema.safeParse(value).success, {
          message: "Pick both the month and the year.",
        })
        .transform((value) => (value === "" ? null : value)),
      description: optionalText(1000),
      marketplaceVisible: z.boolean(),
      openingStock: optionalCount("Enter a whole number of units, 0 or more."),
      lowStockThreshold: optionalCount("Enter a whole number, 0 or more."),
    })
    .superRefine((values, context) => {
      if (mode === "edit" && values.sku === null) {
        context.addIssue({
          code: "custom",
          path: ["sku"],
          message: "Every product needs a SKU. Enter one, or keep the current SKU.",
        });
      }
    });
}
export type ProductFormInput = z.input<ReturnType<typeof productFormSchema>>;
export type ProductFormOutput = z.output<ReturnType<typeof productFormSchema>>;

export function emptyProductForm(defaultTaxRateBps = 0): ProductFormInput {
  return {
    name: "",
    brand: "",
    categoryId: "",
    sku: "",
    barcode: "",
    unit: "pcs",
    packSize: "",
    sellingPrice: "",
    mrp: "",
    purchasePrice: "",
    taxRate: String(bpsToPercent(defaultTaxRateBps)),
    hsnCode: "",
    batchNo: "",
    expiryDate: "",
    description: "",
    marketplaceVisible: true,
    openingStock: "",
    lowStockThreshold: "",
  };
}

export function productToForm(product: Product): ProductFormInput {
  const money = (paise: number | null) => (paise === null ? "" : paiseToRupeesInput(paise));
  return {
    name: product.name,
    brand: product.brand ?? "",
    categoryId: product.categoryId ?? "",
    sku: product.sku,
    barcode: product.barcode ?? "",
    unit: product.unit,
    packSize: product.packSize ?? "",
    sellingPrice: money(product.sellingPricePaise),
    mrp: money(product.mrpPaise),
    purchasePrice: money(product.purchasePricePaise),
    taxRate: String(bpsToPercent(product.taxRateBps)),
    hsnCode: product.hsnCode ?? "",
    batchNo: product.batchNo ?? "",
    expiryDate: product.expiryDate ?? "",
    description: product.description ?? "",
    marketplaceVisible: product.marketplaceVisible,
    openingStock: "",
    lowStockThreshold: String(product.stock.lowStockThreshold),
  };
}

export interface ProductFormAccess {
  /** catalog.cost.view: the purchase price is shown and sent. */
  canViewCost: boolean;
  /** catalog.price.update: price and tax fields of an existing product can change. */
  canEditPrice: boolean;
}

/** Form values → POST body. Blank optional fields are left out (a blank SKU is generated by the server). */
export function toCreateProductBody(
  values: ProductFormOutput,
  access: Pick<ProductFormAccess, "canViewCost">,
): CreateProductBody {
  const optional = <K extends string, V>(key: K, value: V | null) =>
    value === null ? {} : ({ [key]: value } as Record<K, V>);
  return {
    name: values.name,
    ...optional("description", values.description),
    ...optional("brand", values.brand),
    ...optional("categoryId", values.categoryId),
    ...optional("sku", values.sku),
    ...optional("barcode", values.barcode),
    unit: values.unit,
    ...optional("packSize", values.packSize),
    sellingPricePaise: values.sellingPrice,
    ...optional("mrpPaise", values.mrp),
    ...(access.canViewCost ? optional("purchasePricePaise", values.purchasePrice) : {}),
    taxRateBps: values.taxRate,
    ...optional("hsnCode", values.hsnCode),
    ...optional("batchNo", values.batchNo),
    ...optional("expiryDate", values.expiryDate),
    marketplaceVisible: values.marketplaceVisible,
    ...optional("openingStock", values.openingStock),
    ...optional("lowStockThreshold", values.lowStockThreshold),
  };
}

/**
 * Form values → PATCH body: only the fields that differ from `product`, with
 * `null` to clear, plus the product's `version`. Price and tax fields are left
 * out without catalog.price.update, and the purchase price without
 * catalog.cost.view (the API sends it as null then, so it can't be compared).
 */
export function toUpdateProductBody(
  values: ProductFormOutput,
  product: Product,
  access: ProductFormAccess,
): UpdateProductBody {
  const next: Omit<UpdateProductBody, "version"> = {
    name: values.name,
    description: values.description,
    brand: values.brand,
    categoryId: values.categoryId,
    // A blank SKU is rejected by the form on edit; never clear it.
    ...(values.sku === null ? {} : { sku: values.sku }),
    barcode: values.barcode,
    unit: values.unit,
    packSize: values.packSize,
    sellingPricePaise: values.sellingPrice,
    mrpPaise: values.mrp,
    purchasePricePaise: values.purchasePrice,
    taxRateBps: values.taxRate,
    hsnCode: values.hsnCode,
    batchNo: values.batchNo,
    expiryDate: values.expiryDate,
    marketplaceVisible: values.marketplaceVisible,
    ...(values.lowStockThreshold === null ? {} : { lowStockThreshold: values.lowStockThreshold }),
  };
  const current: Omit<UpdateProductBody, "version"> = {
    name: product.name,
    description: product.description,
    brand: product.brand,
    categoryId: product.categoryId,
    sku: product.sku,
    barcode: product.barcode,
    unit: product.unit,
    packSize: product.packSize,
    sellingPricePaise: product.sellingPricePaise,
    mrpPaise: product.mrpPaise,
    purchasePricePaise: product.purchasePricePaise,
    taxRateBps: product.taxRateBps,
    hsnCode: product.hsnCode,
    batchNo: product.batchNo,
    expiryDate: product.expiryDate,
    marketplaceVisible: product.marketplaceVisible,
    lowStockThreshold: product.stock.lowStockThreshold,
  };

  const blocked = new Set<string>([
    ...(access.canEditPrice ? [] : PRICE_FIELDS),
    ...(access.canViewCost ? [] : ["purchasePricePaise"]),
  ]);
  const body: UpdateProductBody = { version: product.version };
  for (const key of Object.keys(next) as (keyof typeof next)[]) {
    if (blocked.has(key)) continue;
    if (next[key] !== current[key]) {
      Object.assign(body, { [key]: next[key] });
    }
  }
  return body;
}

/** True when the PATCH body carries nothing but the version. */
export function isEmptyUpdate(body: UpdateProductBody): boolean {
  return Object.keys(body).length === 1;
}
