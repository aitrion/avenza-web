import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { callsTo, renderWithAppProviders, stubApi } from "@/test/auth-fixtures";
import { navigationState, resetNavigationMock } from "@/test/next-navigation";
import { jsonResponse } from "@/test/render";
import { makeShopSummary, pageMeta } from "@/test/shop-fixtures";

import { ShopsList } from "./shops-list";

vi.mock("next/navigation", () => import("@/test/next-navigation"));

beforeEach(() => {
  resetNavigationMock();
  navigationState.pathname = "/platform-admin/shops";
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-21T06:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

function queryOf(call: Parameters<typeof fetch> | undefined): URLSearchParams {
  const url = String(call?.[0] ?? "");
  return new URLSearchParams(url.split("?")[1] ?? "");
}

describe("ShopsList", () => {
  it("shows status badges, including expired and expiring soon", async () => {
    stubApi({
      "GET /admin/shops": () =>
        jsonResponse({
          data: [
            makeShopSummary({ id: "a".repeat(24), name: "Alpha Store" }),
            makeShopSummary({ id: "b".repeat(24), name: "Beta Mart", isExpired: true }),
            makeShopSummary({ id: "c".repeat(24), name: "Gamma Kirana", validTo: "2027-01-05" }),
            makeShopSummary({ id: "d".repeat(24), name: "Delta Foods", status: "suspended" }),
          ],
          meta: pageMeta(4),
        }),
    });
    renderWithAppProviders(<ShopsList />);

    const table = await screen.findByRole("table", { name: "Shops" });
    const row = (name: string) => within(table).getByRole("link", { name }).closest("tr")!;
    expect(within(row("Alpha Store")).getByText("Active")).toBeInTheDocument();
    expect(within(row("Beta Mart")).getByText("Expired")).toBeInTheDocument();
    expect(within(row("Gamma Kirana")).getByText("Expires in 15 days")).toBeInTheDocument();
    expect(within(row("Delta Foods")).getByText("Suspended")).toBeInTheDocument();
    expect(screen.getByText(/Showing/)).toHaveTextContent("Showing 1–4 of 4 shops");
  });

  it("sends search, status filter and sort to the API and keeps them in the URL", async () => {
    const fetchMock = stubApi({
      "GET /admin/shops": () => jsonResponse({ data: [makeShopSummary()], meta: pageMeta(1) }),
    });
    renderWithAppProviders(<ShopsList />);
    const user = userEvent.setup();
    await screen.findByRole("table", { name: "Shops" });

    expect(Object.fromEntries(queryOf(callsTo(fetchMock, "GET /admin/shops")[0]))).toEqual({
      sort: "-createdAt",
      page: "1",
      pageSize: "20",
    });

    await user.click(screen.getByRole("button", { name: "Expired" }));
    await user.type(screen.getByRole("searchbox", { name: "Search shops" }), "411001");
    await user.click(screen.getByRole("button", { name: "Search" }));
    await user.selectOptions(screen.getByLabelText("Sort shops"), "validTo");

    await waitFor(() => {
      const last = queryOf(callsTo(fetchMock, "GET /admin/shops").at(-1));
      expect(Object.fromEntries(last)).toEqual({
        q: "411001",
        status: "expired",
        sort: "validTo",
        page: "1",
        pageSize: "20",
      });
    });
    expect(navigationState.search).toBe("q=411001&status=expired&sort=validTo");
    expect(screen.getByRole("button", { name: "Expired" })).toHaveAttribute("aria-pressed", "true");
  });

  it("offers to clear filters when nothing matches", async () => {
    navigationState.search = "status=suspended";
    stubApi({ "GET /admin/shops": () => jsonResponse({ data: [], meta: pageMeta(0) }) });
    renderWithAppProviders(<ShopsList />);

    expect(await screen.findByText("No shops match")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Clear filters" })).toBeInTheDocument();
  });
});
