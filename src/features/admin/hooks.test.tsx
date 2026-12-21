import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClientProvider, useQuery, type QueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { callsTo, sentJson, stubApi } from "@/test/auth-fixtures";
import { jsonResponse, makeTestQueryClient } from "@/test/render";
import { makeShop, SHOP_ID } from "@/test/shop-fixtures";

import { useCreateShopMutation, useResendShopInviteMutation, useUpdateShopMutation } from "./hooks";
import { adminKeys, adminQueries } from "./queries";

function wrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

describe("admin queries", () => {
  it("keys lists by their params and parses pages", async () => {
    stubApi({
      "GET /admin/customers": () =>
        jsonResponse({
          data: [
            {
              id: "c1",
              name: "Meena",
              email: "meena@example.com",
              phone: null,
              emailVerified: true,
              status: "active",
              createdAt: "2026-12-01T00:00:00Z",
              lastLoginAt: null,
            },
          ],
          meta: { page: 1, pageSize: 20, totalItems: 1, totalPages: 1 },
        }),
    });
    const queryClient = makeTestQueryClient();
    const params = { q: "meena", page: 1, pageSize: 20 };
    const { result } = renderHook(() => useQuery(adminQueries.customerList(params)), {
      wrapper: wrapper(queryClient),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.data[0]?.name).toBe("Meena");
    expect(adminKeys.customerList(params)).toEqual(["admin", "customers", "list", params]);
  });
});

describe("admin shop mutations", () => {
  it("creating a shop stores it and marks lists and the dashboard stale", async () => {
    stubApi({ "POST /admin/shops": [jsonResponse({ data: makeShop() }, { status: 201 })] });
    const queryClient = makeTestQueryClient();
    const listKey = adminKeys.shopList({
      q: "",
      status: "all",
      sort: "-createdAt",
      page: 1,
      pageSize: 20,
    });
    queryClient.setQueryData(listKey, { data: [] });
    queryClient.setQueryData(adminKeys.dashboard(), { stale: false });

    const { result } = renderHook(() => useCreateShopMutation(), { wrapper: wrapper(queryClient) });
    await act(() =>
      result.current.mutateAsync({
        name: "Sharma",
        ownerName: "Ravi",
        owner: { email: "ravi@example.com" },
        address: {
          line1: "1",
          line2: null,
          city: "Pune",
          district: "Pune",
          state: "Maharashtra",
          pinCode: "411001",
        },
      }),
    );

    expect(queryClient.getQueryData(adminKeys.shop(SHOP_ID))).toMatchObject({ id: SHOP_ID });
    expect(queryClient.getQueryState(listKey)?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(adminKeys.dashboard())?.isInvalidated).toBe(true);
  });

  it("updates validity with a PATCH of only the changed field", async () => {
    const fetchMock = stubApi({
      [`PATCH /admin/shops/${SHOP_ID}`]: [
        jsonResponse({ data: makeShop({ validTo: "2028-12-30" }) }),
      ],
    });
    const queryClient = makeTestQueryClient();
    const { result } = renderHook(() => useUpdateShopMutation(SHOP_ID), {
      wrapper: wrapper(queryClient),
    });
    await act(() => result.current.mutateAsync({ validTo: "2028-12-30" }));

    expect(sentJson(callsTo(fetchMock, `PATCH /admin/shops/${SHOP_ID}`)[0])).toEqual({
      validTo: "2028-12-30",
    });
    expect(queryClient.getQueryData(adminKeys.shop(SHOP_ID))).toMatchObject({
      validTo: "2028-12-30",
    });
  });

  it("resending an invite accepts an empty 202", async () => {
    stubApi({
      [`POST /admin/shops/${SHOP_ID}/resend-invite`]: [new Response(null, { status: 202 })],
    });
    const queryClient = makeTestQueryClient();
    const { result } = renderHook(() => useResendShopInviteMutation(SHOP_ID), {
      wrapper: wrapper(queryClient),
    });
    await act(() => result.current.mutateAsync());
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});
