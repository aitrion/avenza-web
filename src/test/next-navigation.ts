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

export const navigationState = { pathname: "/" };

export function useRouter() {
  return router;
}

export function usePathname() {
  return navigationState.pathname;
}

export function useSearchParams() {
  return new URLSearchParams();
}

export function resetNavigationMock() {
  for (const fn of Object.values(router)) fn.mockReset();
  navigationState.pathname = "/";
}
