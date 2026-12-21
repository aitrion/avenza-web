import { makeMovement } from "@/test/catalog-fixtures";

import {
  adjustFormSchema,
  adjustmentChange,
  EMPTY_ADJUST_FORM,
  inventorySummarySchema,
  MOVEMENT_TYPES,
  movementSourceLabel,
  movementTypeLabel,
  stockInFormSchema,
  stockMovementSchema,
  toAdjustBody,
  toStockInBody,
  type AdjustFormInput,
} from "./schemas";

describe("movement labels", () => {
  it.each([
    ["opening", "Opening stock"],
    ["stock_in", "Stock in"],
    ["sale", "Sale"],
    ["sale_reversal", "Sale cancelled"],
    ["order_reserve", "Reserved for order"],
    ["order_release", "Order released"],
    ["order_fulfil", "Order fulfilled"],
    ["adjust_damage", "Damaged"],
    ["adjust_expiry", "Expired"],
    ["adjust_count", "Stock count"],
    ["adjust_other", "Other adjustment"],
    ["return", "Return"],
  ])("labels %s as %s", (type, label) => {
    expect(movementTypeLabel(type)).toBe(label);
  });

  it("covers every contract type", () => {
    for (const type of MOVEMENT_TYPES) expect(movementTypeLabel(type)).not.toContain("_");
  });

  it("still reads well for a type added later", () => {
    expect(movementTypeLabel("transfer_out")).toBe("Transfer out");
    expect(stockMovementSchema.safeParse(makeMovement({ type: "transfer_out" })).success).toBe(
      true,
    );
  });

  it("uses the server's source label, else a generic one", () => {
    expect(
      movementSourceLabel(
        makeMovement({ source: { type: "bill", id: "x", label: "INV/2026-27/00042" } }),
      ),
    ).toBe("INV/2026-27/00042");
    expect(
      movementSourceLabel(makeMovement({ source: { type: "bill", id: "x", label: null } })),
    ).toBe("Bill");
  });
});

describe("inventorySummarySchema", () => {
  it("keeps a null stock value (no catalog.cost.view)", () => {
    const parsed = inventorySummarySchema.parse({
      products: 1,
      activeProducts: 1,
      totalUnits: 3,
      lowStockCount: 0,
      outOfStockCount: 0,
      stockValuePaise: null,
    });
    expect(parsed.stockValuePaise).toBeNull();
  });
});

describe("stock in", () => {
  it("needs a whole quantity above zero", () => {
    const base = { quantity: "", purchasePrice: "", batchNo: "", expiryDate: "", note: "" };
    expect(stockInFormSchema.safeParse(base).success).toBe(false);
    expect(stockInFormSchema.safeParse({ ...base, quantity: "0" }).success).toBe(false);
    expect(stockInFormSchema.safeParse({ ...base, quantity: "1.5" }).success).toBe(false);
  });

  it("sends paise and leaves blanks out; no price without cost view", () => {
    const values = stockInFormSchema.parse({
      quantity: "24",
      purchasePrice: "18.50",
      batchNo: "B12",
      expiryDate: "2027-06",
      note: "",
    });
    expect(toStockInBody(values, { canViewCost: true })).toEqual({
      quantity: 24,
      purchasePricePaise: 1850,
      batchNo: "B12",
      expiryDate: "2027-06",
    });
    expect(toStockInBody(values, { canViewCost: false })).not.toHaveProperty("purchasePricePaise");
  });
});

describe("adjust", () => {
  const form = (patch: Partial<AdjustFormInput>): AdjustFormInput => ({
    ...EMPTY_ADJUST_FORM,
    ...patch,
  });

  it("sends countedQuantity (never a delta) for a count", () => {
    const values = adjustFormSchema.parse(form({ reason: "count", countedQuantity: "37" }));
    expect(toAdjustBody(values)).toEqual({ reason: "count", countedQuantity: 37 });
  });

  it("sends a negative delta for damage and expiry, whatever the direction says", () => {
    const damage = adjustFormSchema.parse(
      form({ reason: "damage", quantity: "3", direction: "add" }),
    );
    expect(toAdjustBody(damage)).toEqual({ reason: "damage", delta: -3 });
    const expiry = adjustFormSchema.parse(form({ reason: "expiry", quantity: "2" }));
    expect(toAdjustBody(expiry)).toEqual({ reason: "expiry", delta: -2 });
  });

  it("lets 'other' add or remove, and needs a note", () => {
    expect(adjustFormSchema.safeParse(form({ reason: "other", quantity: "2" })).success).toBe(
      false,
    );
    const values = adjustFormSchema.parse(
      form({ reason: "other", quantity: "2", direction: "add", note: "Found in store room" }),
    );
    expect(toAdjustBody(values)).toEqual({
      reason: "other",
      delta: 2,
      note: "Found in store room",
    });
  });

  it("works out the change for the preview", () => {
    expect(adjustmentChange(form({ reason: "count", countedQuantity: "30" }), 40)).toBe(-10);
    expect(adjustmentChange(form({ reason: "damage", quantity: "4" }), 40)).toBe(-4);
    expect(adjustmentChange(form({ reason: "damage", quantity: "" }), 40)).toBeNull();
  });

  it("rejects a zero quantity", () => {
    expect(adjustFormSchema.safeParse(form({ reason: "damage", quantity: "0" })).success).toBe(
      false,
    );
  });
});
