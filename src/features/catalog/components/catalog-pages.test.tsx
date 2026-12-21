import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";

import { authKeys } from "@/features/auth/queries";
import { resetSessionModule, startSession } from "@/features/auth/session";
import { resetSessionStore } from "@/features/auth/session-store";
import { resetAuthBridge } from "@/lib/api";
import {
  callsTo,
  makeMembership,
  makeSession,
  renderWithAppProviders,
  sentJson,
  stubApi,
} from "@/test/auth-fixtures";
import {
  CATEGORY_ID,
  EMPLOYEE_CATALOG_PERMISSIONS,
  makeCategory,
  makeMovement,
  makeProduct,
  OWNER_CATALOG_PERMISSIONS,
  PRODUCT_ID,
} from "@/test/catalog-fixtures";
import { navigationState, resetNavigationMock } from "@/test/next-navigation";
import { jsonResponse, makeTestQueryClient } from "@/test/render";
import { pageMeta, SHOP_ID } from "@/test/shop-fixtures";

import { CategoriesManager } from "./categories-manager";
import { ProductDetail } from "./product-detail";
import { ProductsList } from "./products-list";

vi.mock("next/navigation", () => import("@/test/next-navigation"));

const BASE = `/shops/${SHOP_ID}`;

function setup(
  ui: ReactElement,
  permissions: string[],
  routes: Parameters<typeof stubApi>[0] = {},
) {
  startSession(makeSession());
  const queryClient = makeTestQueryClient();
  const membership = makeMembership({ shopId: SHOP_ID, permissions });
  queryClient.setQueryData(authKeys.memberships(), [membership]);
  const fetchMock = stubApi({
    "GET /me/memberships": () => jsonResponse({ data: [membership] }),
    [`GET ${BASE}/categories`]: () => jsonResponse({ data: [makeCategory()] }),
    [`GET ${BASE}/products`]: () => jsonResponse({ data: [makeProduct()], meta: pageMeta(1) }),
    [`GET ${BASE}/products/${PRODUCT_ID}`]: () => jsonResponse({ data: makeProduct() }),
    [`GET ${BASE}/stock-movements`]: () =>
      jsonResponse({ data: [makeMovement()], meta: pageMeta(1) }),
    ...routes,
  });
  renderWithAppProviders(ui, { queryClient });
  return fetchMock;
}

beforeEach(() => {
  resetNavigationMock();
  resetSessionStore();
  resetSessionModule();
  resetAuthBridge();
  navigationState.params = { shopId: SHOP_ID };
});

describe("ProductsList", () => {
  it("shows the catalogue to an employee without Add or Edit", async () => {
    setup(<ProductsList shopId={SHOP_ID} />, EMPLOYEE_CATALOG_PERMISSIONS);
    const table = await screen.findByRole("table", { name: "Products" });
    expect(within(table).getByRole("link", { name: "Parle-G Biscuits" })).toHaveAttribute(
      "href",
      `/business/${SHOP_ID}/products/${PRODUCT_ID}`,
    );
    expect(within(table).getByText("₹25.00")).toBeInTheDocument();
    expect(within(table).getByText("₹30.00")).toBeInTheDocument();
    expect(within(table).getByText("40 pcs in stock")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Add product" })).not.toBeInTheDocument();
    expect(within(table).queryByRole("link", { name: /Edit/ })).not.toBeInTheDocument();
  });

  it("offers Add and Edit with catalog.manage", async () => {
    setup(<ProductsList shopId={SHOP_ID} />, OWNER_CATALOG_PERMISSIONS);
    const table = await screen.findByRole("table", { name: "Products" });
    expect(screen.getByRole("link", { name: "Add product" })).toHaveAttribute(
      "href",
      `/business/${SHOP_ID}/products/new`,
    );
    expect(within(table).getByRole("link", { name: "Edit Parle-G Biscuits" })).toHaveAttribute(
      "href",
      `/business/${SHOP_ID}/products/${PRODUCT_ID}/edit`,
    );
  });

  it("sends status, stock, category and sort to the server", async () => {
    const fetchMock = setup(<ProductsList shopId={SHOP_ID} />, EMPLOYEE_CATALOG_PERMISSIONS);
    const user = userEvent.setup();
    await screen.findByRole("table", { name: "Products" });
    await user.selectOptions(screen.getByLabelText("Stock level"), "low");
    await user.selectOptions(screen.getByLabelText("Category"), CATEGORY_ID);
    await user.click(screen.getByRole("button", { name: "Inactive" }));
    await waitFor(() => {
      const urls = callsTo(fetchMock, `GET ${BASE}/products`).map(([url]) => String(url));
      expect(urls.at(-1)).toContain("status=inactive");
      expect(urls.at(-1)).toContain("stock=low");
      expect(urls.at(-1)).toContain(`categoryId=${CATEGORY_ID}`);
      expect(urls.at(-1)).toContain("sort=name");
    });
  });

  it("is denied without catalog.view", async () => {
    setup(<ProductsList shopId={SHOP_ID} />, ["shop.view"]);
    expect(await screen.findByText("You can't see this shop's products")).toBeInTheDocument();
  });
});

describe("ProductDetail", () => {
  it("shows an employee the product, stock and movements but no actions or cost", async () => {
    setup(<ProductDetail shopId={SHOP_ID} productId={PRODUCT_ID} />, EMPLOYEE_CATALOG_PERMISSIONS, {
      [`GET ${BASE}/products/${PRODUCT_ID}`]: () =>
        jsonResponse({ data: makeProduct({ purchasePricePaise: null }) }),
    });
    expect(await screen.findByRole("heading", { name: "Parle-G Biscuits" })).toBeInTheDocument();
    expect(
      await screen.findByRole("table", { name: "Recent stock movements" }),
    ).toBeInTheDocument();
    for (const name of ["Stock in", "Adjust", "Deactivate"]) {
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    }
    expect(screen.queryByRole("link", { name: "Edit" })).not.toBeInTheDocument();
    expect(screen.queryByText("Purchase price")).not.toBeInTheDocument();
  });

  it("gives an owner stock actions, edit and deactivate with confirmation", async () => {
    const fetchMock = setup(
      <ProductDetail shopId={SHOP_ID} productId={PRODUCT_ID} />,
      OWNER_CATALOG_PERMISSIONS,
      {
        [`POST ${BASE}/products/${PRODUCT_ID}/deactivate`]: () =>
          jsonResponse({ data: makeProduct({ status: "inactive" }) }),
      },
    );
    await screen.findByRole("heading", { name: "Parle-G Biscuits" });
    expect(screen.getByRole("button", { name: "Stock in" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Adjust" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Edit" })).toBeInTheDocument();
    expect(screen.getByText("Purchase price")).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Deactivate" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Deactivate" }));
    await waitFor(() =>
      expect(callsTo(fetchMock, `POST ${BASE}/products/${PRODUCT_ID}/deactivate`)).toHaveLength(1),
    );
    expect(await screen.findByRole("button", { name: "Activate" })).toBeInTheDocument();
  });

  it("says when the product doesn't exist", async () => {
    setup(<ProductDetail shopId={SHOP_ID} productId={PRODUCT_ID} />, EMPLOYEE_CATALOG_PERMISSIONS, {
      [`GET ${BASE}/products/${PRODUCT_ID}`]: () =>
        jsonResponse({ error: { code: "not_found", message: "Not found." } }, { status: 404 }),
    });
    expect(await screen.findByText("Product not found")).toBeInTheDocument();
  });
});

describe("CategoriesManager", () => {
  const first = makeCategory({ id: "665f1c2a9b1e8a0000000001", name: "Snacks", sortOrder: 10 });
  const second = makeCategory({
    id: "665f1c2a9b1e8a0000000002",
    name: "Dairy",
    sortOrder: 20,
    productCount: 1,
  });

  it("lists categories with counts and no controls for an employee", async () => {
    setup(<CategoriesManager shopId={SHOP_ID} />, EMPLOYEE_CATALOG_PERMISSIONS, {
      [`GET ${BASE}/categories`]: () => jsonResponse({ data: [second, first] }),
    });
    const list = await screen.findByRole("list", { name: "Categories" });
    const items = within(list).getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("Snacks");
    expect(items[1]).toHaveTextContent("Dairy");
    expect(within(list).getByText("1 product")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Move/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("form", { name: "Add a category" })).not.toBeInTheDocument();
  });

  it("adds a category and moves one down with sortOrder writes", async () => {
    const fetchMock = setup(<CategoriesManager shopId={SHOP_ID} />, OWNER_CATALOG_PERMISSIONS, {
      [`GET ${BASE}/categories`]: () => jsonResponse({ data: [first, second] }),
      [`POST ${BASE}/categories`]: () =>
        jsonResponse(
          { data: makeCategory({ id: "665f1c2a9b1e8a0000000003", name: "Toys" }) },
          { status: 201 },
        ),
      [`PATCH ${BASE}/categories/${first.id}`]: () =>
        jsonResponse({ data: { ...first, sortOrder: 20 } }),
      [`PATCH ${BASE}/categories/${second.id}`]: () =>
        jsonResponse({ data: { ...second, sortOrder: 10 } }),
    });
    const user = userEvent.setup();
    await screen.findByRole("list", { name: "Categories" });

    await user.type(screen.getByLabelText("New category"), "Toys");
    await user.click(screen.getByRole("button", { name: "Add category" }));
    await waitFor(() =>
      expect(sentJson(callsTo(fetchMock, `POST ${BASE}/categories`)[0])).toEqual({ name: "Toys" }),
    );

    await user.click(screen.getByRole("button", { name: "Move Snacks down" }));
    await waitFor(() => {
      expect(sentJson(callsTo(fetchMock, `PATCH ${BASE}/categories/${first.id}`)[0])).toEqual({
        sortOrder: 20,
      });
      expect(sentJson(callsTo(fetchMock, `PATCH ${BASE}/categories/${second.id}`)[0])).toEqual({
        sortOrder: 10,
      });
    });
  });

  it("archives after confirmation", async () => {
    const fetchMock = setup(<CategoriesManager shopId={SHOP_ID} />, OWNER_CATALOG_PERMISSIONS, {
      [`GET ${BASE}/categories`]: () => jsonResponse({ data: [first] }),
      [`PATCH ${BASE}/categories/${first.id}`]: () =>
        jsonResponse({ data: { ...first, status: "archived" } }),
    });
    const user = userEvent.setup();
    await screen.findByRole("list", { name: "Categories" });
    await user.click(screen.getByRole("button", { name: "Archive Snacks" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Archive" }));
    await waitFor(() =>
      expect(sentJson(callsTo(fetchMock, `PATCH ${BASE}/categories/${first.id}`)[0])).toEqual({
        status: "archived",
      }),
    );
  });
});
