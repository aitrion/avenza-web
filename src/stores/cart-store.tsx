"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { z } from "zod";
import { useStore } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { createStore } from "zustand/vanilla";

import { objectIdSchema } from "@/validations/common";

/**
 * The customer's cart (M6): client-side only, persisted in localStorage, one
 * shop at a time. Prices kept here are what the shop showed when the item was
 * added: they are labelled as estimates, and checkout always shows the server's
 * preview (POST /orders/preview). Nothing here is ever sent as a price.
 *
 * Same pattern as the location store: a store factory plus a context provider,
 * rehydrated after mount (`skipHydration`), persisted values re-validated.
 */

/** The UI caps each line at 50 (the server caps at 999). */
export const MAX_LINE_QUANTITY = 50;
export const CART_STORAGE_KEY = "avenza.cart";

const cartShopSchema = z.object({
  id: objectIdSchema,
  slug: z.string().max(200),
  name: z.string().max(200),
});
export type CartShop = z.infer<typeof cartShopSchema>;

const cartLineSchema = z.object({
  productId: objectIdSchema,
  name: z.string().max(300),
  unit: z.string().max(40),
  packSize: z.string().max(80).nullable(),
  /** Estimate shown when added; never sent to the server. */
  unitPricePaise: z.number().int().nonnegative(),
  mrpPaise: z.number().int().nonnegative().nullable(),
  quantity: z.number().int().min(1).max(MAX_LINE_QUANTITY),
});
export type CartLine = z.infer<typeof cartLineSchema>;

/** What the cart needs from a product to add it. */
export type CartProduct = Omit<CartLine, "quantity" | "unitPricePaise"> & {
  sellingPricePaise: number;
};

export interface CartState {
  shop: CartShop | null;
  lines: CartLine[];
}

/** "added": new line; "increased": quantity bumped; "at-limit": already 50; "other-shop": ask to replace. */
export type AddResult = "added" | "increased" | "at-limit" | "other-shop";

export interface CartActions {
  /** Adds to the cart of the same shop. Never replaces another shop's cart. */
  add: (shop: CartShop, product: CartProduct, quantity?: number) => AddResult;
  /** Empties the cart and starts a new one at `shop` with this product. */
  replace: (shop: CartShop, product: CartProduct, quantity?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
}

export type CartStore = CartState & CartActions;

export const EMPTY_CART: CartState = { shop: null, lines: [] };

export function clampQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) return 1;
  return Math.min(MAX_LINE_QUANTITY, Math.max(1, Math.trunc(quantity)));
}

function toLine(product: CartProduct, quantity: number): CartLine {
  return {
    productId: product.productId,
    name: product.name,
    unit: product.unit,
    packSize: product.packSize,
    unitPricePaise: product.sellingPricePaise,
    mrpPaise: product.mrpPaise,
    quantity: clampQuantity(quantity),
  };
}

/** Pure: the cart after adding, and what happened. */
export function addToCart(
  state: CartState,
  shop: CartShop,
  product: CartProduct,
  quantity = 1,
): { state: CartState; result: AddResult } {
  if (state.shop && state.shop.id !== shop.id && state.lines.length > 0) {
    return { state, result: "other-shop" };
  }
  const existing = state.lines.find((line) => line.productId === product.productId);
  if (!existing) {
    return {
      state: { shop, lines: [...state.lines, toLine(product, quantity)] },
      result: "added",
    };
  }
  if (existing.quantity >= MAX_LINE_QUANTITY) return { state, result: "at-limit" };
  return {
    state: {
      shop,
      lines: state.lines.map((line) =>
        line.productId === product.productId
          ? { ...line, quantity: clampQuantity(line.quantity + quantity) }
          : line,
      ),
    },
    result: "increased",
  };
}

const persistedCartSchema = z.object({
  shop: cartShopSchema.nullable(),
  lines: z.array(cartLineSchema).max(200),
});

export function createCartStore(storage: () => StateStorage = () => localStorage) {
  return createStore<CartStore>()(
    persist(
      (set, get) => ({
        ...EMPTY_CART,
        add: (shop, product, quantity = 1) => {
          const { state, result } = addToCart(get(), shop, product, quantity);
          if (result === "added" || result === "increased") set(state);
          return result;
        },
        replace: (shop, product, quantity = 1) => set({ shop, lines: [toLine(product, quantity)] }),
        setQuantity: (productId, quantity) =>
          set((state) => ({
            lines: state.lines.map((line) =>
              line.productId === productId ? { ...line, quantity: clampQuantity(quantity) } : line,
            ),
          })),
        remove: (productId) =>
          set((state) => {
            const lines = state.lines.filter((line) => line.productId !== productId);
            return lines.length === 0 ? EMPTY_CART : { lines };
          }),
        clear: () => set(EMPTY_CART),
      }),
      {
        name: CART_STORAGE_KEY,
        version: 1,
        storage: createJSONStorage(storage),
        skipHydration: true,
        partialize: (state) => ({ shop: state.shop, lines: state.lines }),
        merge: (persisted, current) => {
          const parsed = persistedCartSchema.safeParse(persisted);
          if (!parsed.success || !parsed.data.shop || parsed.data.lines.length === 0) {
            return { ...current, ...EMPTY_CART };
          }
          return { ...current, shop: parsed.data.shop, lines: parsed.data.lines };
        },
      },
    ),
  );
}

export type CartStoreApi = ReturnType<typeof createCartStore>;

const CartStoreContext = createContext<CartStoreApi | null>(null);

export function CartStoreProvider({
  children,
  store: provided,
}: {
  children: ReactNode;
  /** Tests pass their own store. */
  store?: CartStoreApi;
}) {
  const [store] = useState(() => provided ?? createCartStore());

  useEffect(() => {
    void store.persist.rehydrate();
  }, [store]);

  return <CartStoreContext.Provider value={store}>{children}</CartStoreContext.Provider>;
}

function useCartStoreApi(): CartStoreApi {
  const store = useContext(CartStoreContext);
  if (!store) throw new Error("useCart must be used inside <CartStoreProvider>.");
  return store;
}

export function useCart<T>(selector: (state: CartStore) => T): T {
  return useStore(useCartStoreApi(), selector);
}

/** True once the persisted cart has been read (kept outside the store state). */
export function useCartHydrated(): boolean {
  const store = useCartStoreApi();
  return useSyncExternalStore(
    (onChange) => store.persist.onFinishHydration(onChange),
    () => store.persist.hasHydrated(),
    () => false,
  );
}

/** Total units in the cart, for the header badge. */
export function cartItemCount(lines: readonly CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

/**
 * The cart's running total at the prices seen when adding. An estimate for
 * display only, always labelled as such; checkout shows the server's total.
 */
export function estimatedSubtotalPaise(lines: readonly CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.unitPricePaise * line.quantity, 0);
}
