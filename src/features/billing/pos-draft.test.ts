import { makeProduct } from "@/test/catalog-fixtures";
import { makeShopCustomer } from "@/test/billing-fixtures";

import {
  DUE_NEEDS_CUSTOMER,
  EMPTY_DRAFT,
  expectedPaymentStatus,
  hasProblems,
  parseDiscount,
  posReducer,
  provisionalSubtotal,
  saveProblems,
  toBillBody,
  type PosAction,
  type PosDraft,
} from "./pos-draft";

const OWNER = { canDiscount: true, canSetDate: true };
const EMPLOYEE = { canDiscount: false, canSetDate: false };
const TODAY = "2026-12-21";
const product = makeProduct();

function reduce(...actions: PosAction[]): PosDraft {
  return actions.reduce(posReducer, EMPTY_DRAFT);
}

describe("posReducer", () => {
  it("adds a product once and bumps the quantity when it is scanned again", () => {
    const draft = reduce(
      { type: "addProduct", product },
      { type: "addProduct", product },
      { type: "addProduct", product: makeProduct({ id: "665f1c2a9b1e8a0099999999" }) },
    );
    expect(draft.lines).toHaveLength(2);
    expect(draft.lines[0]?.quantity).toBe(2);
  });

  it("keeps counts whole and never negative", () => {
    const draft = reduce(
      { type: "addProduct", product },
      { type: "setQuantity", key: product.id, quantity: -4 },
      { type: "setFree", key: product.id, freeQuantity: 2.7 },
    );
    expect(draft.lines[0]).toMatchObject({ quantity: 0, freeQuantity: 2 });
  });
});

describe("toBillBody", () => {
  const base = reduce(
    { type: "addProduct", product },
    { type: "setFree", key: product.id, freeQuantity: 1 },
    { type: "setPrice", key: product.id, priceInput: "22.50" },
    { type: "setDiscount", discount: { type: "percent", input: "2.5" } },
    { type: "setBillDate", billDate: "2026-12-20" },
    { type: "setNotes", notes: "  Deliver later " },
  );

  it("sends prices, discount and date only with the permissions", () => {
    expect(toBillBody(base, OWNER, { paidPaise: 100, today: TODAY })).toEqual({
      items: [{ productId: product.id, quantity: 1, freeQuantity: 1, unitPricePaise: 2250 }],
      discount: { type: "percent", value: 250 },
      payment: { method: "cash", paidPaise: 100 },
      billDate: "2026-12-20",
      notes: "Deliver later",
    });
    expect(toBillBody(base, EMPLOYEE, { paidPaise: 0, today: TODAY, includeNotes: false })).toEqual(
      {
        items: [{ productId: product.id, quantity: 1, freeQuantity: 1 }],
        payment: { method: "cash", paidPaise: 0 },
      },
    );
  });

  it("sends an existing customer by id and a walk-in by name and phone", () => {
    const existing = posReducer(base, {
      type: "setCustomer",
      customer: { kind: "existing", customer: makeShopCustomer() },
    });
    expect(toBillBody(existing, EMPLOYEE, { paidPaise: 0, today: TODAY }).customer).toEqual({
      shopCustomerId: makeShopCustomer().id,
    });
    const walkin = posReducer(base, {
      type: "setCustomer",
      customer: { kind: "walkin", name: "", phone: "98111 22233" },
    });
    expect(toBillBody(walkin, EMPLOYEE, { paidPaise: 0, today: TODAY }).customer).toEqual({
      name: "Walk-in customer",
      phone: "9811122233",
    });
    expect(toBillBody(base, EMPLOYEE, { paidPaise: 0, today: TODAY })).not.toHaveProperty(
      "customer",
    );
  });

  it("leaves an unchanged price out", () => {
    const draft = reduce(
      { type: "addProduct", product },
      { type: "setPrice", key: product.id, priceInput: "25" },
    );
    expect(toBillBody(draft, OWNER, { paidPaise: 0, today: TODAY }).items[0]).toEqual({
      productId: product.id,
      quantity: 1,
    });
  });
});

describe("checks before saving", () => {
  const draft = reduce({ type: "addProduct", product });

  it("needs a saved customer for a due (customer_required_for_due)", () => {
    const none = posReducer(draft, {
      type: "setPayment",
      payment: { mode: "custom", paidInput: "0" },
    });
    expect(saveProblems(none, EMPLOYEE, 2500).customer).toBe(DUE_NEEDS_CUSTOMER);
    const withCustomer = posReducer(none, {
      type: "setCustomer",
      customer: { kind: "existing", customer: makeShopCustomer() },
    });
    expect(hasProblems(saveProblems(withCustomer, EMPLOYEE, 2500))).toBe(false);
  });

  it("rejects paying more than the total and bad discounts", () => {
    const over = posReducer(draft, {
      type: "setPayment",
      payment: { mode: "custom", paidInput: "30" },
    });
    expect(saveProblems(over, EMPLOYEE, 2500).paid).toMatch(/more than the total/);
    expect(parseDiscount({ type: "percent", input: "120" })).toBe("invalid");
    expect(parseDiscount({ type: "amount", input: "10.5" })).toEqual({
      type: "amount",
      value: 1050,
    });
    expect(parseDiscount({ type: "amount", input: "" })).toBeNull();
  });

  it("asks for at least one product", () => {
    expect(saveProblems(EMPTY_DRAFT, EMPLOYEE, null).empty).toBeDefined();
  });

  it("derives the expected status from the server total", () => {
    expect(expectedPaymentStatus(2500, 2500)).toBe("paid");
    expect(expectedPaymentStatus(1000, 2500)).toBe("partial");
    expect(expectedPaymentStatus(0, 2500)).toBe("pending");
  });

  it("sums a provisional subtotal before tax", () => {
    const two = posReducer(draft, { type: "setQuantity", key: product.id, quantity: 2 });
    expect(provisionalSubtotal(two, EMPLOYEE)).toBe(5000);
  });
});
