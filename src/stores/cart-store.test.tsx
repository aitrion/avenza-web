import type { StateStorage } from "zustand/middleware";

import { PRODUCT_ID } from "@/test/catalog-fixtures";
import { OTHER_SHOP_ID, SECOND_PRODUCT_ID } from "@/test/marketplace-fixtures";
import { SHOP_ID } from "@/test/shop-fixtures";

import {
  addToCart,
  CART_STORAGE_KEY,
  cartItemCount,
  clampQuantity,
  createCartStore,
  EMPTY_CART,
  estimatedSubtotalPaise,
  MAX_LINE_QUANTITY,
  type CartProduct,
  type CartShop,
} from "./cart-store";

function memoryStorage(
  initial: Record<string, string> = {},
): StateStorage & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (name) => data.get(name) ?? null,
    setItem: (name, value) => void data.set(name, value),
    removeItem: (name) => void data.delete(name),
  };
}

const SHOP: CartShop = { id: SHOP_ID, slug: "sharma-general-store", name: "Sharma General Store" };
const OTHER_SHOP: CartShop = { id: OTHER_SHOP_ID, slug: "gupta-stores", name: "Gupta Stores" };
const BISCUITS: CartProduct = {
  productId: PRODUCT_ID,
  name: "Parle-G Biscuits",
  unit: "pcs",
  packSize: "250 g",
  sellingPricePaise: 2500,
  mrpPaise: 3000,
};
const ATTA: CartProduct = { ...BISCUITS, productId: SECOND_PRODUCT_ID, name: "Atta 5 kg" };

describe("addToCart", () => {
  it("starts a cart at the product's shop", () => {
    const { state, result } = addToCart(EMPTY_CART, SHOP, BISCUITS);
    expect(result).toBe("added");
    expect(state.shop).toEqual(SHOP);
    expect(state.lines).toEqual([
      expect.objectContaining({ productId: PRODUCT_ID, quantity: 1, unitPricePaise: 2500 }),
    ]);
  });

  it("bumps the quantity of a product already in the cart", () => {
    const once = addToCart(EMPTY_CART, SHOP, BISCUITS).state;
    const { state, result } = addToCart(once, SHOP, BISCUITS, 2);
    expect(result).toBe("increased");
    expect(state.lines[0]?.quantity).toBe(3);
  });

  it("refuses a product from another shop so the UI can ask to replace", () => {
    const cart = addToCart(EMPTY_CART, SHOP, BISCUITS).state;
    const { state, result } = addToCart(cart, OTHER_SHOP, ATTA);
    expect(result).toBe("other-shop");
    expect(state).toBe(cart);
  });

  it(`caps a line at ${MAX_LINE_QUANTITY}`, () => {
    const big = addToCart(EMPTY_CART, SHOP, BISCUITS, 49).state;
    const capped = addToCart(big, SHOP, BISCUITS, 5);
    expect(capped.state.lines[0]?.quantity).toBe(MAX_LINE_QUANTITY);
    expect(addToCart(capped.state, SHOP, BISCUITS).result).toBe("at-limit");
  });
});

describe("clampQuantity", () => {
  it("keeps quantities between 1 and the cap", () => {
    expect(clampQuantity(0)).toBe(1);
    expect(clampQuantity(-4)).toBe(1);
    expect(clampQuantity(2.7)).toBe(2);
    expect(clampQuantity(500)).toBe(MAX_LINE_QUANTITY);
    expect(clampQuantity(Number.NaN)).toBe(1);
  });
});

describe("createCartStore", () => {
  it("adds, replaces, changes quantities and removes", () => {
    const store = createCartStore(() => memoryStorage());
    expect(store.getState().add(SHOP, BISCUITS)).toBe("added");
    expect(store.getState().add(OTHER_SHOP, ATTA)).toBe("other-shop");
    expect(store.getState().shop?.id).toBe(SHOP_ID);

    store.getState().replace(OTHER_SHOP, ATTA, 3);
    expect(store.getState().shop?.id).toBe(OTHER_SHOP_ID);
    expect(store.getState().lines).toHaveLength(1);
    expect(store.getState().lines[0]).toMatchObject({ productId: SECOND_PRODUCT_ID, quantity: 3 });

    store.getState().setQuantity(SECOND_PRODUCT_ID, 80);
    expect(store.getState().lines[0]?.quantity).toBe(MAX_LINE_QUANTITY);
    store.getState().setQuantity(SECOND_PRODUCT_ID, 0);
    expect(store.getState().lines[0]?.quantity).toBe(1);

    store.getState().remove(SECOND_PRODUCT_ID);
    expect(store.getState().lines).toEqual([]);
    expect(store.getState().shop).toBeNull();
  });

  it("persists the cart and restores it in a new tab", async () => {
    const storage = memoryStorage();
    const first = createCartStore(() => storage);
    await first.persist.rehydrate();
    first.getState().add(SHOP, BISCUITS, 2);

    const saved = JSON.parse(storage.data.get(CART_STORAGE_KEY) ?? "{}") as {
      state: { shop: CartShop; lines: unknown[] };
    };
    expect(saved.state.shop.id).toBe(SHOP_ID);
    expect(saved.state.lines).toHaveLength(1);

    const second = createCartStore(() => storage);
    await second.persist.rehydrate();
    expect(second.getState().lines[0]).toMatchObject({ productId: PRODUCT_ID, quantity: 2 });
  });

  it("ignores a tampered persisted cart", async () => {
    const storage = memoryStorage({
      [CART_STORAGE_KEY]: JSON.stringify({
        state: {
          shop: SHOP,
          lines: [{ ...BISCUITS, unitPricePaise: 2500, quantity: 5000 }],
        },
        version: 1,
      }),
    });
    const store = createCartStore(() => storage);
    await store.persist.rehydrate();
    expect(store.getState().lines).toEqual([]);
    expect(store.getState().shop).toBeNull();
  });

  it("counts items and sums an estimate", () => {
    const store = createCartStore(() => memoryStorage());
    store.getState().add(SHOP, BISCUITS, 2);
    store.getState().add(SHOP, { ...ATTA, sellingPricePaise: 25000 }, 1);
    expect(cartItemCount(store.getState().lines)).toBe(3);
    expect(estimatedSubtotalPaise(store.getState().lines)).toBe(30000);
  });
});
