import { screen, within } from "@testing-library/react";

import { authKeys } from "@/features/auth/queries";
import { resetSessionModule, startSession } from "@/features/auth/session";
import { resetSessionStore } from "@/features/auth/session-store";
import { resetAuthBridge } from "@/lib/api";
import {
  callsTo,
  errorResponse,
  makeMembership,
  makeSession,
  renderWithAppProviders,
  stubApi,
} from "@/test/auth-fixtures";
import { BILL_ID } from "@/test/billing-fixtures";
import { navigationState, resetNavigationMock } from "@/test/next-navigation";
import { jsonResponse, makeTestQueryClient } from "@/test/render";
import {
  EMPLOYEE_M5_PERMISSIONS,
  makeMyDashboard,
  makeShopDashboard,
  OWNER_M5_PERMISSIONS,
} from "@/test/report-fixtures";
import { SHOP_ID } from "@/test/shop-fixtures";

import { ShopDashboard } from "./shop-dashboard";

vi.mock("next/navigation", () => import("@/test/next-navigation"));

const DASHBOARD = `GET /shops/${SHOP_ID}/dashboard`;
const MINE = `GET /shops/${SHOP_ID}/dashboard/me`;

function setup(permissions: string[], routes: Parameters<typeof stubApi>[0] = {}) {
  startSession(makeSession());
  const queryClient = makeTestQueryClient();
  const membership = makeMembership({ shopId: SHOP_ID, permissions });
  queryClient.setQueryData(authKeys.memberships(), [membership]);
  const fetchMock = stubApi({
    "GET /me/memberships": () => jsonResponse({ data: [membership] }),
    "GET /me": () => jsonResponse({ data: makeSession().user }),
    [DASHBOARD]: () => jsonResponse({ data: makeShopDashboard() }),
    [MINE]: () => jsonResponse({ data: makeMyDashboard() }),
    ...routes,
  });
  renderWithAppProviders(<ShopDashboard />, { queryClient });
  return fetchMock;
}

beforeEach(() => {
  resetNavigationMock();
  resetSessionStore();
  resetSessionModule();
  resetAuthBridge();
  navigationState.params = { shopId: SHOP_ID };
});

describe("owner dashboard (report.view)", () => {
  it("shows the server's figures and calls only GET …/dashboard", async () => {
    const fetchMock = setup(OWNER_M5_PERMISSIONS);
    const sales = await screen.findByRole("region", { name: "Sales summary" });
    expect(within(sales).getByText("Bills today").parentElement?.parentElement).toHaveTextContent(
      "4",
    );
    expect(within(sales).getByText("₹980.00")).toBeInTheDocument(); // collected today
    expect(within(sales).getByText("₹1,000.00")).toBeInTheDocument(); // yesterday
    expect(within(sales).getByText("₹4,500.00")).toBeInTheDocument(); // this week
    const shop = screen.getByRole("region", { name: "Shop summary" });
    expect(within(shop).getByText("₹13,200.00")).toBeInTheDocument(); // this month
    expect(within(shop).getByText(/10%/)).toBeInTheDocument();
    expect(within(shop).getByText("vs last month to date")).toBeInTheDocument();
    expect(within(shop).getByText("87")).toBeInTheDocument();
    expect(within(shop).getByText("6 new this month")).toBeInTheDocument();
    expect(within(shop).getByText("₹3,450.00")).toBeInTheDocument(); // khata pending
    // Hero: today's sales, compared with yesterday.
    expect(screen.getAllByText("₹1,250.00").length).toBeGreaterThan(0);
    expect(screen.getByText("vs yesterday")).toBeInTheDocument();

    expect(callsTo(fetchMock, DASHBOARD)).toHaveLength(1);
    expect(callsTo(fetchMock, MINE)).toHaveLength(0);
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/inventory/summary"))).toBe(
      false,
    );
  });

  it("links recent bills, low stock and top lists, with an accessible chart", async () => {
    setup(OWNER_M5_PERMISSIONS);
    const recent = await screen.findByRole("region", { name: "Recent bills" });
    expect(within(recent).getByRole("link", { name: /Meena Gupta/ })).toHaveAttribute(
      "href",
      `/business/${SHOP_ID}/bills/${BILL_ID}`,
    );
    const stock = screen.getByRole("region", { name: "Stock health" });
    const low = within(stock).getByRole("list", { name: "Products low on stock" });
    expect(
      within(low).getByRole("link", { name: /Parle-G Biscuits\s*3 left/ }),
    ).toBeInTheDocument();
    expect(within(low).getByRole("link", { name: /Tata Salt\s*Out/ })).toBeInTheDocument();
    expect(within(stock).getByRole("link", { name: /See all low stock/ })).toHaveAttribute(
      "href",
      `/business/${SHOP_ID}/inventory?stock=low`,
    );
    expect(
      screen.getByRole("list", { name: "Best-selling products this month" }),
    ).toHaveTextContent("Parle-G Biscuits");
    expect(screen.getByRole("list", { name: "Top customers this month" })).toHaveTextContent(
      "Meena Gupta",
    );
    // 30 focusable columns, each with a text alternative, plus a table view.
    const chart = screen.getByRole("group", { name: "Sales overview: sales per day" });
    expect(within(chart).getAllByRole("img")).toHaveLength(30);
    expect(
      within(chart).getByRole("img", { name: "Mon, 21 Dec: ₹1,250.00, 4 bills" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("table", { name: "Sales overview: sales per day" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Reports/ })).toHaveAttribute(
      "href",
      `/business/${SHOP_ID}/reports`,
    );
  });

  it("shows the orders empty state while there are no online orders", async () => {
    setup(OWNER_M5_PERMISSIONS);
    const orders = await screen.findByRole("region", { name: "Online orders" });
    expect(within(orders).getByText("No online orders yet")).toBeInTheDocument();
    expect(within(orders).getByRole("link", { name: "Open queue" })).toHaveAttribute(
      "href",
      `/business/${SHOP_ID}/orders`,
    );
  });

  it("leaves the orders card out without order.view", async () => {
    setup(OWNER_M5_PERMISSIONS.filter((permission) => permission !== "order.view"));
    await screen.findByRole("list", { name: "Top customers this month" });
    expect(screen.queryByRole("region", { name: "Online orders" })).not.toBeInTheDocument();
  });

  it("renders order counts and recent orders once they exist (M6)", async () => {
    setup(OWNER_M5_PERMISSIONS, {
      [DASHBOARD]: () =>
        jsonResponse({
          data: makeShopDashboard({
            orders: { placed: 2, accepted: 1, preparing: 0, ready: 3 },
            recentOrders: [
              {
                id: "665f1c2a9b1e8a0099999999",
                orderNumber: "ORD-000012",
                customerName: "Asha Verma",
                status: "ready",
                grandTotalPaise: 52000,
                createdAt: "2026-12-21T05:00:00Z",
              },
            ],
          }),
        }),
    });
    const orders = await screen.findByRole("region", { name: "Online orders" });
    expect(within(orders).queryByText("No online orders yet")).not.toBeInTheDocument();
    expect(within(orders).getByRole("link", { name: "New: 2" })).toHaveAttribute(
      "href",
      `/business/${SHOP_ID}/orders?status=placed`,
    );
    const list = within(orders).getByRole("list", { name: "Recent orders" });
    expect(list).toHaveTextContent("ORD-000012");
    expect(list).toHaveTextContent("₹520.00");
    expect(within(list).getByText("Ready")).toBeInTheDocument();
    expect(within(list).getByRole("link")).toHaveAttribute(
      "href",
      `/business/${SHOP_ID}/orders?q=ORD-000012`,
    );
  });

  it("guides a new shop with no bills to its first bill", async () => {
    setup(OWNER_M5_PERMISSIONS, {
      [DASHBOARD]: () =>
        jsonResponse({
          data: makeShopDashboard({
            today: { salesPaise: 0, billCount: 0, collectedPaise: 0 },
            allTime: { salesPaise: 0, billCount: 0 },
            recentBills: [],
            topProducts: [],
            topCustomers: [],
          }),
        }),
    });
    expect(
      await screen.findByText("No sales yet", { selector: "p.font-semibold" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Create the first bill/ })[0]).toHaveAttribute(
      "href",
      `/business/${SHOP_ID}/bills/new`,
    );
    expect(screen.getByText("No bills yet")).toBeInTheDocument();
    expect(screen.getByText("No sales this month")).toBeInTheDocument();
  });

  it("shows the error state with a retry when the dashboard fails", async () => {
    setup(OWNER_M5_PERMISSIONS, {
      [DASHBOARD]: () => errorResponse(500, "internal_error", "Something broke."),
    });
    expect(await screen.findByText("We couldn't load the dashboard")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /try again|retry/i })).toBeInTheDocument();
  });

  it("shows the permission-denied state on a 403", async () => {
    setup(OWNER_M5_PERMISSIONS, {
      [DASHBOARD]: () => errorResponse(403, "forbidden", "No."),
    });
    expect(await screen.findByText("You don't have access to this")).toBeInTheDocument();
  });
});

describe("employee dashboard (no report.view)", () => {
  it("shows the member's own figures and calls only GET …/dashboard/me", async () => {
    const fetchMock = setup(EMPLOYEE_M5_PERMISSIONS);
    const mine = await screen.findByRole("region", { name: "Your sales summary" });
    expect(within(mine).getByText("₹7,800.00")).toBeInTheDocument();
    expect(within(mine).getByText("31 bills")).toBeInTheDocument();
    expect(screen.getByText("3 bills by you today")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Your sales: sales per day" })).toBeInTheDocument();
    expect(
      within(screen.getByRole("group", { name: "Your sales: sales per day" })).getAllByRole("img"),
    ).toHaveLength(14);
    expect(screen.getByRole("region", { name: "Your recent bills" })).toHaveTextContent(
      "INV/2026-27/00077",
    );
    // A prominent New bill action, and no Reports shortcut.
    expect(screen.getAllByRole("link", { name: /New bill/ })[0]).toHaveAttribute(
      "href",
      `/business/${SHOP_ID}/bills/new`,
    );
    expect(screen.queryByRole("link", { name: /Reports/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Shop summary" })).not.toBeInTheDocument();

    expect(callsTo(fetchMock, MINE)).toHaveLength(1);
    expect(callsTo(fetchMock, DASHBOARD)).toHaveLength(0);
  });

  it("fetches no figures for a member who cannot create bills", async () => {
    const fetchMock = setup(["shop.view", "catalog.view"]);
    expect(await screen.findByText("No sales figures for you here")).toBeInTheDocument();
    expect(callsTo(fetchMock, MINE)).toHaveLength(0);
    expect(callsTo(fetchMock, DASHBOARD)).toHaveLength(0);
    expect(screen.queryByRole("link", { name: /New bill/ })).not.toBeInTheDocument();
  });
});
