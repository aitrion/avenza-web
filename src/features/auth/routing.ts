import type { Route } from "next";

import type { Membership, User } from "./schemas";

/**
 * Where a user goes after signing in (V1_BUILD_SPEC.md M1):
 *   super_admin            → /platform-admin
 *   one shop membership    → /business/{shopId}
 *   several memberships    → /business (shop picker)
 *   otherwise              → /account (customer dashboard)
 *
 * A `?from=` return path wins when it is a safe same-site path the user may open.
 * This only picks a page; every area is protected by the backend.
 */

type RoutingUser = Pick<User, "platformRole">;
type RoutingMembership = Pick<Membership, "shopId">;

/** Pages a return path must never point back to. */
const AUTH_PATHS = [
  "/login",
  "/register",
  "/verify-email",
  "/forgot-password",
  "/reset-password",
  "/invite",
];

function isUnder(path: string, base: string): boolean {
  return path === base || path.startsWith(`${base}/`) || path.startsWith(`${base}?`);
}

/**
 * Returns a same-origin path (pathname + search) or null. Rejects absolute and
 * protocol-relative URLs, backslash tricks, control characters and auth pages.
 */
export function sanitizeReturnPath(from: string | null | undefined): string | null {
  if (!from) return null;
  const value = from.trim();
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
  if (/[\u0000-\u001f\u007f]/.test(value)) return null;
  let url: URL;
  try {
    url = new URL(value, "https://avenza.invalid");
  } catch {
    return null;
  }
  if (url.origin !== "https://avenza.invalid") return null;
  const path = `${url.pathname}${url.search}`;
  if (AUTH_PATHS.some((base) => isUnder(url.pathname, base))) return null;
  return path;
}

/** Whether this user may open `path` (usability only; the backend decides). */
export function isPathAllowedFor(
  path: string,
  user: RoutingUser,
  memberships: readonly RoutingMembership[] | null,
): boolean {
  const pathname = path.split("?")[0] ?? path;
  if (isUnder(pathname, "/platform-admin")) return user.platformRole === "super_admin";
  if (isUnder(pathname, "/business")) {
    if (!memberships || memberships.length === 0) return false;
    const shopId = pathname.split("/")[2];
    return !shopId || memberships.some((membership) => membership.shopId === shopId);
  }
  return true;
}

/** The user's home area, ignoring any return path. */
export function getHomePath(
  user: RoutingUser,
  memberships: readonly RoutingMembership[] | null,
): Route {
  if (user.platformRole === "super_admin") return "/platform-admin";
  if (memberships && memberships.length === 1 && memberships[0]) {
    return `/business/${memberships[0].shopId}` as Route;
  }
  if (memberships && memberships.length > 1) return "/business";
  return "/account";
}

export function getPostLoginPath(input: {
  user: RoutingUser;
  memberships: readonly RoutingMembership[] | null;
  from?: string | null;
}): Route {
  const from = sanitizeReturnPath(input.from);
  if (from && isPathAllowedFor(from, input.user, input.memberships)) return from as Route;
  return getHomePath(input.user, input.memberships);
}

/** /login?from=… for a page that needs a signed-in user. */
export function loginPathFor(returnTo: string | null | undefined): Route {
  const from = sanitizeReturnPath(returnTo);
  return (from && from !== "/" ? `/login?from=${encodeURIComponent(from)}` : "/login") as Route;
}
