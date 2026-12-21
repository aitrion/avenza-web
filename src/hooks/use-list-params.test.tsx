import { act, renderHook } from "@testing-library/react";

import { navigationState, resetNavigationMock, router } from "@/test/next-navigation";

import { useListParams } from "./use-list-params";

vi.mock("next/navigation", () => import("@/test/next-navigation"));

beforeEach(() => {
  resetNavigationMock();
  navigationState.pathname = "/platform-admin/shops";
});

const DEFAULTS = { q: "", status: "all" };
const ALLOWED = { status: ["all", "active", "suspended"] };

describe("useListParams", () => {
  it("reads valid values from the URL and ignores invalid ones", () => {
    navigationState.search = "q=rice&status=bogus&page=3&pageSize=7";
    const { result } = renderHook(() => useListParams(DEFAULTS, ALLOWED));
    expect(result.current.params).toEqual({ q: "rice", status: "all", page: 3, pageSize: 20 });
  });

  it("writes changes to the URL, leaving defaults out, and resets the page on filter change", () => {
    navigationState.search = "page=4";
    const { result } = renderHook(() => useListParams(DEFAULTS, ALLOWED));

    act(() => result.current.setParams({ status: "active" }));
    expect(result.current.params).toMatchObject({ status: "active", page: 1 });
    expect(router.replace).toHaveBeenLastCalledWith("/platform-admin/shops?status=active", {
      scroll: false,
    });

    act(() => result.current.setParams({ page: 2, pageSize: 50 }));
    expect(router.replace).toHaveBeenLastCalledWith(
      "/platform-admin/shops?status=active&page=2&pageSize=50",
      { scroll: false },
    );

    act(() => result.current.setParams({ status: "all", q: "" }));
    expect(router.replace).toHaveBeenLastCalledWith("/platform-admin/shops?pageSize=50", {
      scroll: false,
    });
  });
});
