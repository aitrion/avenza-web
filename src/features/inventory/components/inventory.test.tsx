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
  EMPLOYEE_CATALOG_PERMISSIONS,
  makeMovement,
  makeProduct,
  makeSummary,
  OWNER_CATALOG_PERMISSIONS,
  PRODUCT_ID,
} from "@/test/catalog-fixtures";
import { navigationState, resetNavigationMock } from "@/test/next-navigation";
import { jsonResponse, makeTestQueryClient } from "@/test/render";
import { pageMeta, SHOP_ID } from "@/test/shop-fixtures";

import { AdjustStockDialog } from "./adjust-stock-dialog";
import { InventoryOverview } from "./inventory-overview";
import { MovementsList } from "./movements-list";
import { StockInDialog } from "./stock-in-dialog";

vi.mock("next/navigation", () => import("@/test/next-navigation"));

const BASE = `/shops/${SHOP_ID}`;
const PRODUCT = `${BASE}/products/${PRODUCT_ID}`;
const LOW = makeProduct({
  id: "665f1c2a9b1e8a0033333333",
  name: "Amul Butter",
  categoryName: "Dairy",
  stock: { available: 0, reserved: 0, lowStockThreshold: 5, isLow: true, isOut: true },
});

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
    [`GET ${BASE}/inventory/summary`]: () => jsonResponse({ data: makeSummary() }),
    [`GET ${BASE}/inventory/low-stock`]: () => jsonResponse({ data: [LOW] }),
    [`GET ${BASE}/products`]: () => jsonResponse({ data: [makeProduct(), LOW], meta: pageMeta(2) }),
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

describe("AdjustStockDialog", () => {
  function renderDialog(routes: Parameters<typeof stubApi>[0] = {}) {
    const fetchMock = setup(
      <AdjustStockDialog shopId={SHOP_ID} product={makeProduct()} open onOpenChange={vi.fn()} />,
      OWNER_CATALOG_PERMISSIONS,
      {
        [`POST ${PRODUCT}/adjust`]: () =>
          jsonResponse({
            data: makeProduct({ stock: { ...makeProduct().stock, available: 37 } }),
          }),
        ...routes,
      },
    );
    return { fetchMock, user: userEvent.setup() };
  }

  it("sends the counted quantity for a count and shows the resulting change", async () => {
    const { fetchMock, user } = renderDialog();
    await user.selectOptions(screen.getByLabelText("Reason"), "count");
    await user.type(screen.getByLabelText(/^Counted quantity/), "37");
    expect(screen.getByText("(−3)")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save adjustment" }));
    await waitFor(() =>
      expect(sentJson(callsTo(fetchMock, `POST ${PRODUCT}/adjust`)[0])).toEqual({
        reason: "count",
        countedQuantity: 37,
      }),
    );
  });

  it("sends a negative delta for damage", async () => {
    const { fetchMock, user } = renderDialog();
    await user.type(screen.getByLabelText(/^Quantity to remove/), "3");
    await user.type(screen.getByLabelText(/^Note/), "Crushed carton");
    await user.click(screen.getByRole("button", { name: "Save adjustment" }));
    await waitFor(() =>
      expect(sentJson(callsTo(fetchMock, `POST ${PRODUCT}/adjust`)[0])).toEqual({
        reason: "damage",
        delta: -3,
        note: "Crushed carton",
      }),
    );
  });

  it("won't remove more than is in stock", async () => {
    const { fetchMock, user } = renderDialog();
    await user.type(screen.getByLabelText(/^Quantity to remove/), "41");
    expect(screen.getByText("That would take stock below zero.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save adjustment" }));
    expect(
      await screen.findByText("Only 40 pcs in stock. You can't remove more than that."),
    ).toBeInTheDocument();
    expect(callsTo(fetchMock, `POST ${PRODUCT}/adjust`)).toHaveLength(0);
  });

  it("shows the server's available count on insufficient_stock", async () => {
    const { user } = renderDialog({
      [`POST ${PRODUCT}/adjust`]: () =>
        jsonResponse(
          {
            error: {
              code: "insufficient_stock",
              message: "Not enough stock.",
              details: { available: 2 },
            },
          },
          { status: 409 },
        ),
    });
    await user.type(screen.getByLabelText(/^Quantity to remove/), "5");
    await user.click(screen.getByRole("button", { name: "Save adjustment" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Only 2 pcs are in stock now");
  });

  it("lets 'other' add stock with a note", async () => {
    const { fetchMock, user } = renderDialog();
    await user.selectOptions(screen.getByLabelText("Reason"), "other");
    await user.click(screen.getByLabelText("Add stock (+)"));
    await user.type(screen.getByLabelText(/^Quantity to add/), "4");
    await user.type(screen.getByLabelText(/^Note/), "Found in the store room");
    await user.click(screen.getByRole("button", { name: "Save adjustment" }));
    await waitFor(() =>
      expect(sentJson(callsTo(fetchMock, `POST ${PRODUCT}/adjust`)[0])).toEqual({
        reason: "other",
        delta: 4,
        note: "Found in the store room",
      }),
    );
  });
});

describe("StockInDialog", () => {
  it("posts the quantity and purchase price in paise", async () => {
    const fetchMock = setup(
      <StockInDialog
        shopId={SHOP_ID}
        product={makeProduct()}
        open
        onOpenChange={vi.fn()}
        canViewCost
      />,
      OWNER_CATALOG_PERMISSIONS,
      { [`POST ${PRODUCT}/stock-in`]: () => jsonResponse({ data: makeProduct() }) },
    );
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/^Quantity/), "24");
    expect(screen.getByText("(+24)")).toBeInTheDocument();
    await user.type(screen.getByLabelText(/^Purchase price per unit/), "18.5");
    await user.click(screen.getByRole("button", { name: "Add stock" }));
    await waitFor(() =>
      expect(sentJson(callsTo(fetchMock, `POST ${PRODUCT}/stock-in`)[0])).toEqual({
        quantity: 24,
        purchasePricePaise: 1850,
      }),
    );
  });

  it("doesn't ask for the purchase price without catalog.cost.view", () => {
    setup(
      <StockInDialog
        shopId={SHOP_ID}
        product={makeProduct()}
        open
        onOpenChange={vi.fn()}
        canViewCost={false}
      />,
      ["inventory.view", "inventory.stock_in"],
    );
    expect(screen.queryByLabelText(/^Purchase price/)).not.toBeInTheDocument();
  });
});

describe("InventoryOverview", () => {
  it("shows the summary, low-stock alerts and the stock table with actions for an owner", async () => {
    setup(<InventoryOverview shopId={SHOP_ID} />, OWNER_CATALOG_PERMISSIONS);
    const summary = await screen.findByRole("region", { name: "Stock summary" });
    expect(await within(summary).findByText("1,840")).toBeInTheDocument();
    expect(within(summary).getByText("Stock value")).toBeInTheDocument();
    expect(within(summary).getByText("₹1,23,456.00")).toBeInTheDocument();

    const alerts = screen.getByRole("region", { name: "Low-stock alerts" });
    expect(await within(alerts).findByRole("link", { name: "Amul Butter" })).toBeInTheDocument();
    expect(
      within(alerts).getByRole("button", { name: "Stock in Amul Butter" }),
    ).toBeInTheDocument();

    const table = await screen.findByRole("table", { name: "Stock" });
    expect(within(table).getByRole("columnheader", { name: "Purchase price" })).toBeInTheDocument();
    expect(
      within(table).getByRole("button", { name: "Adjust Parle-G Biscuits" }),
    ).toBeInTheDocument();
  });

  it("opens the stock-in dialog from a row", async () => {
    setup(<InventoryOverview shopId={SHOP_ID} />, OWNER_CATALOG_PERMISSIONS);
    const table = await screen.findByRole("table", { name: "Stock" });
    const user = userEvent.setup();
    await user.click(within(table).getByRole("button", { name: "Stock in Parle-G Biscuits" }));
    expect(await screen.findByRole("dialog", { name: "Stock in" })).toBeInTheDocument();
  });

  it("gives an employee a read-only view: no stock value, cost or actions", async () => {
    setup(<InventoryOverview shopId={SHOP_ID} />, EMPLOYEE_CATALOG_PERMISSIONS, {
      [`GET ${BASE}/inventory/summary`]: () =>
        jsonResponse({ data: makeSummary({ stockValuePaise: null }) }),
    });
    const summary = await screen.findByRole("region", { name: "Stock summary" });
    expect(await within(summary).findByText("1,840")).toBeInTheDocument();
    expect(within(summary).queryByText("Stock value")).not.toBeInTheDocument();

    const table = await screen.findByRole("table", { name: "Stock" });
    expect(
      within(table).queryByRole("columnheader", { name: "Purchase price" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Stock in/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Adjust/ })).not.toBeInTheDocument();
  });

  it("asks the server for low stock sorted by stock", async () => {
    const fetchMock = setup(<InventoryOverview shopId={SHOP_ID} />, EMPLOYEE_CATALOG_PERMISSIONS);
    await screen.findByRole("table", { name: "Stock" });
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Low stock" }));
    await waitFor(() => {
      const url = String(callsTo(fetchMock, `GET ${BASE}/products`).at(-1)?.[0]);
      expect(url).toContain("stock=low");
      expect(url).toContain("sort=stock");
      expect(url).toContain("status=active");
    });
  });
});

describe("MovementsList", () => {
  it("labels each movement and shows signed, coloured deltas with the balance", async () => {
    setup(<MovementsList shopId={SHOP_ID} />, EMPLOYEE_CATALOG_PERMISSIONS, {
      [`GET ${BASE}/stock-movements`]: () =>
        jsonResponse({
          data: [
            makeMovement({
              id: "665f1c2a9b1e8a0044444441",
              type: "sale",
              availableDelta: -2,
              balanceAfter: 38,
              source: { type: "bill", id: "665f1c2a9b1e8a0055555555", label: "INV/2026-27/00042" },
            }),
            makeMovement({
              id: "665f1c2a9b1e8a0044444442",
              type: "adjust_damage",
              availableDelta: -1,
              balanceAfter: 37,
              reason: "damage",
              note: "Torn pack",
            }),
            makeMovement({ id: "665f1c2a9b1e8a0044444443" }),
          ],
          meta: pageMeta(3),
        }),
    });
    const table = await screen.findByRole("table", { name: "Stock movements" });
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows[0]).toHaveTextContent("Sale");
    expect(rows[0]).toHaveTextContent("Removed −2");
    expect(rows[0]).toHaveTextContent("38");
    expect(rows[0]).toHaveTextContent("INV/2026-27/00042");
    expect(within(rows[0]!).getByRole("link", { name: "INV/2026-27/00042" })).toHaveAttribute(
      "href",
      `/business/${SHOP_ID}/bills/665f1c2a9b1e8a0055555555`,
    );
    expect(rows[1]).toHaveTextContent("Damaged");
    expect(rows[1]).toHaveTextContent("Torn pack");
    expect(rows[2]).toHaveTextContent("Stock in");
    expect(rows[2]).toHaveTextContent("Added +24");
    expect(rows[2]).toHaveTextContent("Stock received");
  });

  it("filters by type and date range on the server", async () => {
    const fetchMock = setup(<MovementsList shopId={SHOP_ID} />, EMPLOYEE_CATALOG_PERMISSIONS);
    await screen.findByRole("table", { name: "Stock movements" });
    const user = userEvent.setup();
    await user.selectOptions(screen.getByLabelText("Type"), "adjust_count");
    await user.type(screen.getByLabelText("From"), "2026-12-01");
    await user.type(screen.getByLabelText("To"), "2026-12-21");
    await user.click(screen.getByRole("button", { name: "Apply dates" }));
    await waitFor(() => {
      const url = String(callsTo(fetchMock, `GET ${BASE}/stock-movements`).at(-1)?.[0]);
      expect(url).toContain("type=adjust_count");
      expect(url).toContain("from=2026-12-01");
      expect(url).toContain("to=2026-12-21");
    });
  });

  it("rejects a range that ends before it starts", async () => {
    setup(<MovementsList shopId={SHOP_ID} />, EMPLOYEE_CATALOG_PERMISSIONS);
    await screen.findByRole("table", { name: "Stock movements" });
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("From"), "2026-12-21");
    await user.type(screen.getByLabelText("To"), "2026-12-01");
    await user.click(screen.getByRole("button", { name: "Apply dates" }));
    expect(
      await screen.findByText("The start date must be on or before the end date."),
    ).toBeInTheDocument();
  });

  it("filters to one product from the URL and names it", async () => {
    navigationState.search = `productId=${PRODUCT_ID}`;
    const fetchMock = setup(<MovementsList shopId={SHOP_ID} />, EMPLOYEE_CATALOG_PERMISSIONS, {
      [`GET ${PRODUCT}`]: () => jsonResponse({ data: makeProduct() }),
    });
    expect(await screen.findByText("Parle-G Biscuits", { selector: "span" })).toBeInTheDocument();
    await waitFor(() =>
      expect(String(callsTo(fetchMock, `GET ${BASE}/stock-movements`).at(-1)?.[0])).toContain(
        `productId=${PRODUCT_ID}`,
      ),
    );
  });
});
