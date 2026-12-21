import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { resetSessionModule, startSession } from "@/features/auth/session";
import { resetSessionStore } from "@/features/auth/session-store";
import { resetAuthBridge } from "@/lib/api";
import {
  callsTo,
  errorResponse,
  makeSession,
  renderWithAppProviders,
  sentJson,
  stubApi,
} from "@/test/auth-fixtures";
import { makeCategory, makeProduct, PRODUCT_ID } from "@/test/catalog-fixtures";
import { resetNavigationMock } from "@/test/next-navigation";
import { jsonResponse } from "@/test/render";
import { SHOP_ID } from "@/test/shop-fixtures";

import type { CatalogAccess } from "../access";
import type { Product } from "../schemas";
import { ProductForm } from "./product-form";

vi.mock("next/navigation", () => import("@/test/next-navigation"));

const OWNER: CatalogAccess = {
  canViewCatalog: true,
  canManageCatalog: true,
  canEditPrice: true,
  canViewCost: true,
  canViewInventory: true,
  canStockIn: true,
  canAdjust: true,
};

const PRODUCTS = `/shops/${SHOP_ID}/products`;
const PRODUCT = `${PRODUCTS}/${PRODUCT_ID}`;

function stub(routes: Parameters<typeof stubApi>[0] = {}) {
  return stubApi({
    [`GET /shops/${SHOP_ID}/categories`]: () => jsonResponse({ data: [makeCategory()] }),
    ...routes,
  });
}

function renderCreate(access: CatalogAccess = OWNER, onSaved = vi.fn()) {
  renderWithAppProviders(
    <ProductForm
      mode="create"
      shopId={SHOP_ID}
      access={access}
      defaultTaxRateBps={1800}
      cancelHref="/business"
      onSaved={onSaved}
    />,
  );
  return onSaved;
}

function renderEdit(
  access: CatalogAccess = OWNER,
  { product = makeProduct(), onReload = vi.fn(async () => undefined), onSaved = vi.fn() } = {},
) {
  renderWithAppProviders(
    <ProductForm
      mode="edit"
      shopId={SHOP_ID}
      access={access}
      product={product}
      onReload={onReload}
      cancelHref="/business"
      onSaved={onSaved}
    />,
  );
  return { onReload, onSaved };
}

beforeEach(() => {
  resetNavigationMock();
  resetSessionStore();
  resetSessionModule();
  resetAuthBridge();
  startSession(makeSession());
});

describe("ProductForm: create", () => {
  it("requires a name and a selling price before calling the API", async () => {
    const fetchMock = stub();
    renderCreate();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Add product" }));
    expect(
      await screen.findByText("Enter the product name (at least 2 characters)."),
    ).toBeInTheDocument();
    expect(screen.getByText("Enter the selling price.")).toBeInTheDocument();
    expect(callsTo(fetchMock, `POST ${PRODUCTS}`)).toHaveLength(0);
  });

  it("warns, without blocking, when the selling price is above the MRP", async () => {
    stub();
    renderCreate();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/^Selling price/), "50");
    expect(screen.queryByText(/higher than the MRP/)).not.toBeInTheDocument();
    await user.type(screen.getByLabelText(/^MRP/), "40");
    expect(await screen.findByText(/higher than the MRP/)).toBeInTheDocument();
  });

  it("does not submit when a scanner presses Enter in the barcode field", async () => {
    const fetchMock = stub({
      [`POST ${PRODUCTS}`]: () => jsonResponse({ data: makeProduct() }, { status: 201 }),
    });
    const onSaved = renderCreate();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/^Product name/), "Parle-G");
    await user.type(screen.getByLabelText(/^Selling price/), "25");
    await user.type(screen.getByLabelText(/^Barcode/), "8901719100013{Enter}");
    expect(screen.getByLabelText(/^Barcode/)).toHaveValue("8901719100013");
    expect(callsTo(fetchMock, `POST ${PRODUCTS}`)).toHaveLength(0);
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("asks for opening stock on create", () => {
    stub();
    renderCreate();
    expect(screen.getByLabelText(/^Opening stock/)).toBeInTheDocument();
  });

  it("posts rupees as paise, GST as bps, and the opening stock", async () => {
    const created = makeProduct({ name: "Parle-G" });
    const fetchMock = stub({
      [`POST ${PRODUCTS}`]: () => jsonResponse({ data: created }, { status: 201 }),
    });
    const onSaved = renderCreate();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/^Product name/), "Parle-G");
    await user.type(screen.getByLabelText(/^Selling price/), "25.50");
    await user.type(screen.getByLabelText(/^MRP/), "30");
    await user.type(screen.getByLabelText(/^Purchase price/), "19.99");
    await user.selectOptions(screen.getByLabelText("GST rate"), "12");
    await user.type(screen.getByLabelText(/^Opening stock/), "24");
    await user.click(screen.getByRole("button", { name: "Add product" }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(created, "create"));
    expect(sentJson(callsTo(fetchMock, `POST ${PRODUCTS}`)[0])).toEqual({
      name: "Parle-G",
      unit: "pcs",
      sellingPricePaise: 2550,
      mrpPaise: 3000,
      purchasePricePaise: 1999,
      taxRateBps: 1200,
      marketplaceVisible: true,
      openingStock: 24,
    });
  });

  it("puts sku_taken and barcode_taken on their fields", async () => {
    stub({
      [`POST ${PRODUCTS}`]: [
        errorResponse(409, "sku_taken", "SKU already used."),
        errorResponse(409, "barcode_taken", "Barcode already used."),
      ],
    });
    renderCreate();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/^Product name/), "Parle-G");
    await user.type(screen.getByLabelText(/^Selling price/), "25");
    await user.type(screen.getByLabelText(/^SKU/), "SKU-1");
    await user.type(screen.getByLabelText(/^Barcode/), "890");
    await user.click(screen.getByRole("button", { name: "Add product" }));

    const sku = screen.getByLabelText(/^SKU/);
    await waitFor(() => expect(sku).toHaveAttribute("aria-invalid", "true"));
    expect(
      screen.getByText("Another product in this shop already uses this SKU."),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Add product" }));
    await waitFor(() =>
      expect(screen.getByLabelText(/^Barcode/)).toHaveAttribute("aria-invalid", "true"),
    );
    expect(
      screen.getByText("Another product in this shop already uses this barcode."),
    ).toBeInTheDocument();
  });

  it("hides the purchase price without catalog.cost.view", () => {
    stub();
    renderCreate({ ...OWNER, canViewCost: false });
    expect(screen.queryByLabelText(/^Purchase price/)).not.toBeInTheDocument();
  });

  it("adds a category inline without submitting the product", async () => {
    const fresh = makeCategory({ id: "665f1c2a9b1e8a0022222222", name: "Dairy" });
    const fetchMock = stub({
      [`GET /shops/${SHOP_ID}/categories`]: [
        jsonResponse({ data: [makeCategory()] }),
        jsonResponse({ data: [makeCategory(), fresh] }),
      ],
      [`POST /shops/${SHOP_ID}/categories`]: () => jsonResponse({ data: fresh }, { status: 201 }),
    });
    renderCreate();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Add category" }));
    await user.type(screen.getByLabelText("New category name"), "Dairy{Enter}");
    await waitFor(() => expect(screen.getByLabelText(/^Category/)).toHaveValue(fresh.id));
    expect(sentJson(callsTo(fetchMock, `POST /shops/${SHOP_ID}/categories`)[0])).toEqual({
      name: "Dairy",
    });
    expect(callsTo(fetchMock, `POST ${PRODUCTS}`)).toHaveLength(0);
  });
});

describe("ProductForm: edit", () => {
  it("does not offer opening stock (stock changes go through stock in / adjust)", () => {
    stub();
    renderEdit();
    expect(screen.queryByLabelText(/^Opening stock/)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/^Low-stock alert at/)).toHaveValue("10");
  });

  it("patches only the changed fields with the version", async () => {
    const saved: Product = makeProduct({ name: "Parle-G Gold", version: 4 });
    const fetchMock = stub({ [`PATCH ${PRODUCT}`]: () => jsonResponse({ data: saved }) });
    const { onSaved } = renderEdit();
    const user = userEvent.setup();
    const name = screen.getByLabelText(/^Product name/);
    await user.clear(name);
    await user.type(name, "Parle-G Gold");
    const price = screen.getByLabelText(/^Selling price/);
    await user.clear(price);
    await user.type(price, "27.5");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(saved, "edit"));
    expect(sentJson(callsTo(fetchMock, `PATCH ${PRODUCT}`)[0])).toEqual({
      version: 3,
      name: "Parle-G Gold",
      sellingPricePaise: 2750,
    });
  });

  it("explains a 409 conflict and reloads on request", async () => {
    stub({ [`PATCH ${PRODUCT}`]: () => errorResponse(409, "conflict", "Stale version.") });
    const { onReload, onSaved } = renderEdit();
    const user = userEvent.setup();
    const name = screen.getByLabelText(/^Product name/);
    await user.clear(name);
    await user.type(name, "Parle-G Gold");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("This product was changed by someone else")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reload the latest version" }));
    expect(onReload).toHaveBeenCalledTimes(1);
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("shows prices read-only without catalog.price.update and never sends them", async () => {
    const fetchMock = stub({
      [`PATCH ${PRODUCT}`]: () => jsonResponse({ data: makeProduct({ name: "New" }) }),
    });
    renderEdit({ ...OWNER, canEditPrice: false });
    expect(screen.queryByLabelText(/^Selling price/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText("GST rate")).not.toBeInTheDocument();
    expect(
      screen.getByText("Only someone allowed to change prices can edit these."),
    ).toBeInTheDocument();
    expect(screen.getByText("₹25.00")).toBeInTheDocument();

    const user = userEvent.setup();
    const name = screen.getByLabelText(/^Product name/);
    await user.clear(name);
    await user.type(name, "New");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(callsTo(fetchMock, `PATCH ${PRODUCT}`)).toHaveLength(1));
    expect(sentJson(callsTo(fetchMock, `PATCH ${PRODUCT}`)[0])).toEqual({
      version: 3,
      name: "New",
    });
  });
});
