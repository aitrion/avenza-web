import { useQuery } from "@tanstack/react-query";
import { screen } from "@testing-library/react";

import { authKeys } from "@/features/auth/queries";
import { resetSessionModule, startSession } from "@/features/auth/session";
import { resetSessionStore } from "@/features/auth/session-store";
import { apiRequest, resetAuthBridge } from "@/lib/api";
import {
  errorResponse,
  makeMembership,
  makeSession,
  makeUser,
  renderWithAppProviders,
  stubApi,
} from "@/test/auth-fixtures";
import { navigationState, resetNavigationMock } from "@/test/next-navigation";
import { jsonResponse, makeTestQueryClient } from "@/test/render";
import { z } from "zod";

import { BusinessShell } from "./business-shell";

vi.mock("next/navigation", () => import("@/test/next-navigation"));

const SHOP = "665f1c2a9b1e8a00aaaaaaaa";

function ShopProbe() {
  const query = useQuery({
    queryKey: ["shops", SHOP, "probe"],
    queryFn: () => apiRequest(`/shops/${SHOP}/probe`, z.unknown()),
    retry: false,
  });
  return <p>{query.isError ? "probe failed" : "probe"}</p>;
}

function renderShell(memberships: ReturnType<typeof makeMembership>[][]) {
  startSession(makeSession());
  const queryClient = makeTestQueryClient();
  queryClient.setQueryData(authKeys.me(), makeUser());
  const fetchMock = stubApi({
    "GET /me/memberships": memberships.map((data) => jsonResponse({ data })),
    [`GET /shops/${SHOP}/probe`]: () => errorResponse(403, "shop_expired", "Validity ended."),
  });
  renderWithAppProviders(
    <BusinessShell>
      <ShopProbe />
    </BusinessShell>,
    { queryClient },
  );
  return fetchMock;
}

beforeEach(() => {
  resetNavigationMock();
  resetSessionStore();
  resetSessionModule();
  resetAuthBridge();
  navigationState.pathname = `/business/${SHOP}`;
  navigationState.params = { shopId: SHOP };
});

describe("BusinessShell", () => {
  it("shows the inactive-shop banner for a suspended shop", async () => {
    renderShell([[makeMembership({ shopId: SHOP, shopStatus: "suspended" })]]);
    expect(await screen.findByText("This shop is not active")).toBeInTheDocument();
    expect(screen.getByText(/has suspended this shop/)).toBeInTheDocument();
  });

  it("refetches memberships when a shop request fails with shop_expired", async () => {
    renderShell([
      [makeMembership({ shopId: SHOP, permissions: ["shop.view"] })],
      [makeMembership({ shopId: SHOP, permissions: ["shop.view"], shopValid: false })],
    ]);
    expect(await screen.findByText("probe failed")).toBeInTheDocument();
    expect(await screen.findByText(/validity period has ended/)).toBeInTheDocument();
  });
});
