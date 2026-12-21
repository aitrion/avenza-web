/**
 * A controllable stand-in for `next/navigation` in component tests:
 *   vi.mock("next/navigation", () => import("@/test/next-navigation"));
 */
export const router = {
  push: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
  back: vi.fn(),
  forward: vi.fn(),
  prefetch: vi.fn(),
};

export const navigationState: {
  pathname: string;
  /** Query string without "?", returned by useSearchParams. */
  search: string;
  /** Dynamic route params, returned by useParams. */
  params: Record<string, string>;
} = { pathname: "/", search: "", params: {} };

export function useRouter() {
  return router;
}

export function usePathname() {
  return navigationState.pathname;
}

export function useSearchParams() {
  return new URLSearchParams(navigationState.search);
}

export function useParams() {
  return navigationState.params;
}

export function notFound(): never {
  throw new Error("NEXT_NOT_FOUND");
}

/** Like the real router, push and replace change the current URL. */
function applyUrl(href: string) {
  const [pathname = "/", search = ""] = href.split("?");
  navigationState.pathname = pathname;
  navigationState.search = search;
}

export function resetNavigationMock() {
  for (const fn of Object.values(router)) fn.mockReset();
  router.push.mockImplementation(applyUrl);
  router.replace.mockImplementation(applyUrl);
  navigationState.pathname = "/";
  navigationState.search = "";
  navigationState.params = {};
}
