import { screen, within } from "@testing-library/react";

import { authKeys } from "@/features/auth/queries";
import { resetSessionModule, startSession } from "@/features/auth/session";
import { resetSessionStore } from "@/features/auth/session-store";
import { resetAuthBridge } from "@/lib/api";
import { makeMembership, makeSession, renderWithAppProviders, stubApi } from "@/test/auth-fixtures";
import {
  EMPLOYEE_CATALOG_PERMISSIONS,
  makeSummary,
  OWNER_CATALOG_PERMISSIONS,
} from "@/test/catalog-fixtures";
import { navigationState, resetNavigationMock } from "@/test/next-navigation";
import { jsonResponse, makeTestQueryClient } from "@/test/render";
import { SHOP_ID } from "@/test/shop-fixtures";

import { ShopDashboard } from "./shop-dashboard";

vi.mock("next/navigation", () => import("@/test/next-navigation"));

function setup(permissions: string[]) {
  startSession(makeSession());
  const queryClient = makeTestQueryClient();
  const membership = makeMembership({ shopId: SHOP_ID, permissions });
  queryClient.setQueryData(authKeys.memberships(), [membership]);
  stubApi({
    "GET /me/memberships": () => jsonResponse({ data: [membership] }),
    "GET /me": () => jsonResponse({ data: makeSession().user }),
    [`GET /shops/${SHOP_ID}/inventory/summary`]: () => jsonResponse({ data: makeSummary() }),
  });
  renderWithAppProviders(<ShopDashboard />, { queryClient });
}

beforeEach(() => {
  resetNavigationMock();
  resetSessionStore();
  resetSessionModule();
  resetAuthBridge();
  navigationState.params = { shopId: SHOP_ID };
});

describe("ShopDashboard (M3)", () => {
  it("links Products and Inventory and shows the live low-stock count", async () => {
    setup(OWNER_CATALOG_PERMISSIONS);
    expect(await screen.findByRole("link", { name: /Products/ })).toHaveAttribute(
      "href",
      `/business/${SHOP_ID}/products`,
    );
    expect(await screen.findByRole("link", { name: /Inventory\s*6 need stock/ })).toHaveAttribute(
      "href",
      `/business/${SHOP_ID}/inventory`,
    );
    const summary = screen.getByRole("region", { name: "Shop summary" });
    expect(await within(summary).findByText("6")).toBeInTheDocument();
  });

  it("hides the shortcuts from a member without catalogue or stock access", async () => {
    setup(["shop.view"]);
    await screen.findByText("Business dashboard");
    expect(screen.queryByRole("link", { name: /Products/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Inventory/ })).not.toBeInTheDocument();
  });

  it("gives an employee the read-only sections too", async () => {
    setup(EMPLOYEE_CATALOG_PERMISSIONS);
    expect(await screen.findByRole("link", { name: /Products/ })).toBeInTheDocument();
  });
});
