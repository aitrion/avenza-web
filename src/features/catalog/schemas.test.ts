import { makeCategory, makeProduct } from "@/test/catalog-fixtures";

import {
  emptyProductForm,
  isEmptyUpdate,
  productFormSchema,
  productSchema,
  productToForm,
  reorderCategories,
  stockLevel,
  toCreateProductBody,
  toUpdateProductBody,
  type ProductFormInput,
} from "./schemas";

const FULL_ACCESS = { canViewCost: true, canEditPrice: true };

function parse(input: Partial<ProductFormInput>, mode: "create" | "edit" = "create") {
  return productFormSchema(mode).safeParse({ ...emptyProductForm(1800), ...input });
}

describe("productSchema", () => {
  it("parses the contract shape and keeps version", () => {
    const product = productSchema.parse(makeProduct());
    expect(product.version).toBe(3);
    expect(product.stock).toEqual({
      available: 40,
      reserved: 0,
      lowStockThreshold: 10,
      isLow: false,
      isOut: false,
    });
  });

  it("turns missing optional fields into null (purchase price hidden without cost view)", () => {
    const raw: Record<string, unknown> = { ...makeProduct() };
    delete raw.purchasePricePaise;
    delete raw.barcode;
    delete raw.expiryDate;
    const product = productSchema.parse(raw);
    expect(product.purchasePricePaise).toBeNull();
    expect(product.barcode).toBeNull();
    expect(product.expiryDate).toBeNull();
  });

  it("rejects an unknown unit or a non-integer price", () => {
    expect(productSchema.safeParse(makeProduct({ unit: "crate" as "pcs" })).success).toBe(false);
    expect(productSchema.safeParse({ ...makeProduct(), sellingPricePaise: 25.5 }).success).toBe(
      false,
    );
  });
});

describe("stockLevel", () => {
  it("prefers out over low", () => {
    expect(stockLevel({ isLow: true, isOut: true })).toBe("out");
    expect(stockLevel({ isLow: true, isOut: false })).toBe("low");
    expect(stockLevel({ isLow: false, isOut: false })).toBe("in");
  });
});

describe("productFormSchema", () => {
  it("requires a name and a selling price", () => {
    const result = parse({ name: "", sellingPrice: "" });
    expect(result.success).toBe(false);
    const paths = result.error?.issues.map((issue) => issue.path.join("."));
    expect(paths).toEqual(expect.arrayContaining(["name", "sellingPrice"]));
  });

  it("converts rupees to integer paise and GST percent to bps", () => {
    const result = parse({
      name: "Rice 5 kg",
      sellingPrice: "349.90",
      mrp: "399",
      purchasePrice: "0.29",
      taxRate: "5",
    });
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({
      sellingPrice: 34990,
      mrp: 39900,
      purchasePrice: 29,
      taxRate: 500,
    });
    expect(Number.isInteger(result.data?.purchasePrice)).toBe(true);
  });

  it("turns blank optional fields into null", () => {
    const result = parse({ name: "Soap", sellingPrice: "40" });
    expect(result.data).toMatchObject({
      brand: null,
      categoryId: null,
      sku: null,
      barcode: null,
      mrp: null,
      purchasePrice: null,
      hsnCode: null,
      expiryDate: null,
      openingStock: null,
      lowStockThreshold: null,
    });
  });

  it("rejects bad money, HSN, half-picked expiry and fractional stock", () => {
    const result = parse({
      name: "Soap",
      sellingPrice: "12.345",
      hsnCode: "12",
      expiryDate: "2027",
      openingStock: "2.5",
    });
    const paths = result.error?.issues.map((issue) => issue.path.join("."));
    expect(paths).toEqual(
      expect.arrayContaining(["sellingPrice", "hsnCode", "expiryDate", "openingStock"]),
    );
  });

  it("lets the SKU be blank on create (server generates it) but not on edit", () => {
    expect(parse({ name: "Soap", sellingPrice: "40", sku: "" }, "create").success).toBe(true);
    const edit = parse({ name: "Soap", sellingPrice: "40", sku: "" }, "edit");
    expect(edit.error?.issues[0]?.path).toEqual(["sku"]);
  });
});

describe("toCreateProductBody", () => {
  it("sends paise and bps and leaves out blank optional fields", () => {
    const values = productFormSchema("create").parse({
      ...emptyProductForm(1800),
      name: "Parle-G",
      sellingPrice: "25",
      openingStock: "24",
      lowStockThreshold: "5",
    });
    expect(toCreateProductBody(values, { canViewCost: true })).toEqual({
      name: "Parle-G",
      unit: "pcs",
      sellingPricePaise: 2500,
      taxRateBps: 1800,
      marketplaceVisible: true,
      openingStock: 24,
      lowStockThreshold: 5,
    });
  });

  it("drops the purchase price without catalog.cost.view", () => {
    const values = productFormSchema("create").parse({
      ...emptyProductForm(0),
      name: "Parle-G",
      sellingPrice: "25",
      purchasePrice: "20",
    });
    expect(toCreateProductBody(values, { canViewCost: false })).not.toHaveProperty(
      "purchasePricePaise",
    );
    expect(toCreateProductBody(values, { canViewCost: true })).toHaveProperty(
      "purchasePricePaise",
      2000,
    );
  });
});

describe("toUpdateProductBody", () => {
  const product = makeProduct();
  const edit = (patch: Partial<ProductFormInput>) =>
    productFormSchema("edit").parse({ ...productToForm(product), ...patch });

  it("sends only changed fields plus version", () => {
    const body = toUpdateProductBody(
      edit({ name: "Parle-G Gold", mrp: "35" }),
      product,
      FULL_ACCESS,
    );
    expect(body).toEqual({ version: 3, name: "Parle-G Gold", mrpPaise: 3500 });
  });

  it("sends null to clear an optional field", () => {
    const body = toUpdateProductBody(edit({ barcode: "", brand: "" }), product, FULL_ACCESS);
    expect(body).toEqual({ version: 3, barcode: null, brand: null });
  });

  it("is empty (version only) when nothing changed", () => {
    const body = toUpdateProductBody(edit({}), product, FULL_ACCESS);
    expect(isEmptyUpdate(body)).toBe(true);
  });

  it("never sends price or tax fields without catalog.price.update", () => {
    const body = toUpdateProductBody(
      edit({ sellingPrice: "99", taxRate: "5", name: "New name" }),
      product,
      { canViewCost: true, canEditPrice: false },
    );
    expect(body).toEqual({ version: 3, name: "New name" });
  });

  it("does not clear a hidden purchase price without catalog.cost.view", () => {
    const hidden = makeProduct({ purchasePricePaise: null });
    const values = productFormSchema("edit").parse(productToForm(hidden));
    const body = toUpdateProductBody(values, hidden, { canViewCost: false, canEditPrice: true });
    expect(body).not.toHaveProperty("purchasePricePaise");
  });

  it("sends a changed low-stock threshold", () => {
    const body = toUpdateProductBody(edit({ lowStockThreshold: "3" }), product, FULL_ACCESS);
    expect(body).toEqual({ version: 3, lowStockThreshold: 3 });
  });
});

describe("productToForm", () => {
  it("shows paise as rupees and bps as a GST percent", () => {
    expect(productToForm(makeProduct())).toMatchObject({
      sellingPrice: "25",
      mrp: "30",
      purchasePrice: "20",
      taxRate: "18",
      lowStockThreshold: "10",
      openingStock: "",
    });
  });
});

describe("reorderCategories", () => {
  const a = makeCategory({ id: "a", name: "A", sortOrder: 0 });
  const b = makeCategory({ id: "b", name: "B", sortOrder: 0 });
  const c = makeCategory({ id: "c", name: "C", sortOrder: 0 });

  it("renumbers so categories that all start at 0 can move", () => {
    expect(reorderCategories([a, b, c], "c", "up")).toEqual([
      { id: "a", sortOrder: 10 },
      { id: "c", sortOrder: 20 },
      { id: "b", sortOrder: 30 },
    ]);
  });

  it("only writes the categories whose number changes", () => {
    const list = [
      makeCategory({ id: "a", sortOrder: 10 }),
      makeCategory({ id: "b", sortOrder: 20 }),
      makeCategory({ id: "c", sortOrder: 30 }),
    ];
    expect(reorderCategories(list, "a", "down")).toEqual([
      { id: "b", sortOrder: 10 },
      { id: "a", sortOrder: 20 },
    ]);
  });

  it("does nothing at the ends", () => {
    expect(reorderCategories([a, b], "a", "up")).toEqual([]);
    expect(reorderCategories([a, b], "b", "down")).toEqual([]);
  });
});
