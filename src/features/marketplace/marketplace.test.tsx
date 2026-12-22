import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";

import { resetSessionModule } from "@/features/auth/session";
import { resetSessionStore } from "@/features/auth/session-store";
import { CartView } from "@/features/cart/components/cart-view";
import { resetAuthBridge } from "@/lib/api";
import { CartStoreProvider, createCartStore, type CartStoreApi } from "@/stores/cart-store";
import { LOCATION_STORAGE_KEY, LocationStoreProvider } from "@/stores/location-store";
import { callsTo, renderWithAppProviders, stubApi } from "@/test/auth-fixtures";
import { PRODUCT_ID } from "@/test/catalog-fixtures";
import {
  makeComparedProduct,
  makeMarketProduct,
  makeMarketShop,
  makePaymentOptions,
  OTHER_SHOP_ID,
  SECOND_PRODUCT_ID,
} from "@/test/marketplace-fixtures";
import { navigationState, resetNavigationMock } from "@/test/next-navigation";
import { jsonResponse } from "@/test/render";
import { pageMeta, SHOP_ID } from "@/test/shop-fixtures";

import { PriceCompare } from "./components/price-compare";
import { ShopStorefront } from "./components/shop-storefront";
import { ShopsBrowser } from "./components/shops-browser";
import {
  comparedProductSchema,
  marketCategoryListSchema,
  marketProductSchema,
  marketShopDetailSchema,
  marketShopSchema,
  paymentOptionsSchema,
  stockLevel,
} from "./schemas";

vi.mock("next/navigation", () => import("@/test/next-navigation"));

function savePin(pinCode: string) {
  localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify({ state: { pinCode }, version: 1 }));
}

async function renderPublic(ui: ReactElement, cart: CartStoreApi = createCartStore()) {
  let result: ReturnType<typeof renderWithAppProviders> | undefined;
  await act(async () => {
    result = renderWithAppProviders(
      <LocationStoreProvider>
        <CartStoreProvider store={cart}>{ui}</CartStoreProvider>
      </LocationStoreProvider>,
    );
  });
  return { ...result!, cart };
}

beforeEach(() => {
  localStorage.clear();
  resetNavigationMock();
  resetSessionStore();
  resetSessionModule();
  resetAuthBridge();
});

describe("marketplace schemas", () => {
  it("parse the contract fixtures", () => {
    expect(marketShopDetailSchema.parse(makeMarketShop()).categories).toHaveLength(2);
    const { categories: _categories, ...shop } = makeMarketShop();
    expect(marketShopSchema.parse(shop).productCount).toBe(42);
    expect(marketProductSchema.parse(makeMarketProduct()).inStock).toBe(true);
    expect(comparedProductSchema.parse(makeComparedProduct()).offers).toHaveLength(2);
    expect(paymentOptionsSchema.parse(makePaymentOptions()).bank?.ifsc).toBe("HDFC0001234");
    expect(
      marketCategoryListSchema.parse([{ name: "Biscuits", productCount: 4, shopCount: 2 }]),
    ).toHaveLength(1);
  });

  it("never needs an exact stock count", () => {
    const product = marketProductSchema.parse({ ...makeMarketProduct(), available: 3 });
    expect(product).not.toHaveProperty("available");
    expect(stockLevel({ inStock: true, lowStock: false })).toBe("in");
    expect(stockLevel({ inStock: true, lowStock: true })).toBe("low");
    expect(stockLevel({ inStock: false, lowStock: true })).toBe("out");
  });

  it("treats missing categories as none and payment options without bank details", () => {
    const { categories: _categories, ...shop } = makeMarketShop();
    expect(marketShopDetailSchema.parse(shop).categories).toEqual([]);
    const options = paymentOptionsSchema.parse({ ...makePaymentOptions(), bank: undefined });
    expect(options.bank).toBeNull();
  });
});

describe("ShopsBrowser", () => {
  it("asks for a PIN code first", async () => {
    stubApi({});
    await renderPublic(<ShopsBrowser />);
    expect(await screen.findByText("Enter your PIN code")).toBeInTheDocument();
  });

  it("lists shops for the saved PIN code with badges and product counts", async () => {
    savePin("411001");
    const { categories: _categories, ...shop } = makeMarketShop({ offersDelivery: true });
    const fetchMock = stubApi({
      "GET /marketplace/shops": () => jsonResponse({ data: [shop], meta: pageMeta(1) }),
      "GET /marketplace/categories": () =>
        jsonResponse({ data: [{ name: "Biscuits", productCount: 12, shopCount: 3 }] }),
    });
    await renderPublic(<ShopsBrowser />);

    const list = await screen.findByRole("list", { name: "Shops" });
    expect(within(list).getByText("Sharma General Store")).toBeInTheDocument();
    expect(within(list).getByText("Pickup")).toBeInTheDocument();
    expect(within(list).getByText("Delivery")).toBeInTheDocument();
    expect(within(list).getByText("42 products")).toBeInTheDocument();
    expect(within(list).getByRole("link")).toHaveAttribute("href", "/shops/sharma-general-store");
    expect(String(callsTo(fetchMock, "GET /marketplace/shops")[0]?.[0])).toContain(
      "pinCode=411001",
    );
    expect(await screen.findByRole("link", { name: /Biscuits/ })).toHaveAttribute(
      "href",
      "/compare?category=Biscuits",
    );
  });

  it("says when there are no shops in the PIN code", async () => {
    savePin("854104");
    stubApi({
      "GET /marketplace/shops": () => jsonResponse({ data: [], meta: pageMeta(0) }),
      "GET /marketplace/categories": () => jsonResponse({ data: [] }),
    });
    await renderPublic(<ShopsBrowser />);
    expect(await screen.findByText("No shops on AVENZA in 854104 yet")).toBeInTheDocument();
  });
});

describe("ShopStorefront", () => {
  function storefrontRoutes(products = [makeMarketProduct()]) {
    return stubApi({
      "GET /marketplace/shops/sharma-general-store": () => jsonResponse({ data: makeMarketShop() }),
      [`GET /marketplace/shops/${SHOP_ID}/products`]: () =>
        jsonResponse({ data: products, meta: pageMeta(products.length) }),
    });
  }

  it("shows products with stock wording, never counts, and filters by category and stock", async () => {
    const fetchMock = storefrontRoutes([
      makeMarketProduct(),
      makeMarketProduct({ id: SECOND_PRODUCT_ID, name: "Atta 5 kg", lowStock: true }),
      makeMarketProduct({ id: "665f1c2a9b1e8a0011113333", name: "Ghee 1 l", inStock: false }),
    ]);
    const user = userEvent.setup();
    await renderPublic(<ShopStorefront slugOrId="sharma-general-store" />);

    const list = await screen.findByRole("list", { name: "Products" });
    expect(within(list).getByText("In stock")).toBeInTheDocument();
    expect(within(list).getByText("Only a few left")).toBeInTheDocument();
    expect(within(list).getByText("Out of stock")).toBeInTheDocument();
    expect(within(list).getByRole("button", { name: "Add Ghee 1 l to cart" })).toBeDisabled();

    const categories = screen.getByRole("navigation", { name: "Categories" });
    await user.click(within(categories).getByRole("button", { name: /Biscuits/ }));
    await user.selectOptions(screen.getByLabelText("Stock"), "in");
    await waitFor(() => {
      const url = String(
        callsTo(fetchMock, `GET /marketplace/shops/${SHOP_ID}/products`).at(-1)?.[0],
      );
      expect(url).toContain("categoryId=665f1c2a9b1e8a0000000c01");
      expect(url).toContain("inStock=true");
    });
  });

  it("asks before replacing a cart from another shop", async () => {
    storefrontRoutes();
    const cart = createCartStore();
    cart.getState().add(
      { id: OTHER_SHOP_ID, slug: "gupta-stores", name: "Gupta Stores" },
      {
        productId: SECOND_PRODUCT_ID,
        name: "Atta 5 kg",
        unit: "pcs",
        packSize: null,
        sellingPricePaise: 25000,
        mrpPaise: null,
      },
    );
    const user = userEvent.setup();
    await renderPublic(<ShopStorefront slugOrId="sharma-general-store" />, cart);

    await user.click(await screen.findByRole("button", { name: "Add Parle-G Biscuits to cart" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Start a new cart?" });
    expect(within(dialog).getByText(/items from Gupta Stores/)).toBeInTheDocument();
    expect(cart.getState().shop?.id).toBe(OTHER_SHOP_ID);

    await user.click(
      within(dialog).getByRole("button", { name: "Replace with Sharma General Store" }),
    );
    expect(cart.getState().shop?.id).toBe(SHOP_ID);
    expect(cart.getState().lines.map((line) => line.productId)).toEqual([PRODUCT_ID]);
  });

  it("hides ordering for a browse-only shop", async () => {
    stubApi({
      "GET /marketplace/shops/sharma-general-store": () =>
        jsonResponse({ data: makeMarketShop({ acceptsOrders: false }) }),
      [`GET /marketplace/shops/${SHOP_ID}/products`]: () =>
        jsonResponse({ data: [makeMarketProduct()], meta: pageMeta(1) }),
    });
    await renderPublic(<ShopStorefront slugOrId="sharma-general-store" />);
    expect(await screen.findByText(/isn't taking online orders/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /to cart/ })).not.toBeInTheDocument();
  });
});

describe("PriceCompare", () => {
  it("lists offers cheapest first, each linking to its shop", async () => {
    savePin("411001");
    navigationState.search = "q=parle";
    const fetchMock = stubApi({
      "GET /marketplace/categories": () => jsonResponse({ data: [] }),
      "GET /marketplace/products/search": () =>
        jsonResponse({ data: [makeComparedProduct()], meta: pageMeta(1) }),
    });
    await renderPublic(<PriceCompare />);

    const result = await screen.findByRole("list", { name: "Price comparison" });
    expect(within(result).getByText("₹23.00 – ₹25.00")).toBeInTheDocument();
    expect(within(result).getByText("Lowest price")).toBeInTheDocument();
    const links = within(result).getAllByRole("link", { name: /View at shop/ });
    expect(links[0]).toHaveAttribute("href", `/shops/${OTHER_SHOP_ID}?q=Parle-G%20Biscuits`);
    expect(String(callsTo(fetchMock, "GET /marketplace/products/search")[0]?.[0])).toContain(
      "pinCode=411001",
    );
  });
});

describe("CartView", () => {
  it("labels prices as estimates and caps quantities", async () => {
    const cart = createCartStore();
    cart.getState().add(
      { id: SHOP_ID, slug: "sharma-general-store", name: "Sharma General Store" },
      {
        productId: PRODUCT_ID,
        name: "Parle-G Biscuits",
        unit: "pcs",
        packSize: "250 g",
        sellingPricePaise: 2500,
        mrpPaise: 3000,
      },
      49,
    );
    const user = userEvent.setup();
    await renderPublic(<CartView />, cart);

    expect(await screen.findByText("Estimated total")).toBeInTheDocument();
    expect(screen.getByText(/Prices are estimates/)).toBeInTheDocument();
    const stepper = screen.getByRole("group", { name: "Quantity of Parle-G Biscuits" });
    await user.click(within(stepper).getByRole("button", { name: "Increase quantity" }));
    expect(cart.getState().lines[0]?.quantity).toBe(50);
    expect(within(stepper).getByRole("button", { name: "Increase quantity" })).toBeDisabled();
    expect(screen.getByRole("link", { name: /Go to checkout/ })).toHaveAttribute(
      "href",
      "/checkout",
    );
  });
});
