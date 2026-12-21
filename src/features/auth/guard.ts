import type { Route } from "next";

import { getHomePath, loginPathFor } from "./routing";
import type { Membership, User } from "./schemas";
import type { SessionStatus } from "./session-store";

/**
 * Pure decision for the client-side area guards. Usability only: it decides what
 * to render, never what the user may do. The backend enforces every request.
 */

export type GuardRequirement =
  /** /account: any signed-in user. */
  | "signed-in"
  /** /platform-admin: platformRole super_admin. */
  | "super-admin"
  /** /business: at least one shop membership. */
  | "shop-member";

export type GuardDecision =
  | { kind: "loading"; label: string }
  | { kind: "unavailable" }
  | { kind: "redirect"; to: Route }
  | { kind: "denied"; reason: "not-super-admin" | "no-membership"; home: Route }
  | { kind: "error"; error: unknown }
  | { kind: "allowed" };

export interface GuardInput {
  requirement: GuardRequirement;
  status: SessionStatus;
  /** Current path, used as the `from` of the login redirect. */
  pathname: string;
  user: { data: User | undefined; error: unknown };
  memberships: { data: Membership[] | undefined; error: unknown };
}

export function decideAccess(input: GuardInput): GuardDecision {
  const { requirement, status, user, memberships } = input;

  if (status === "restoring") return { kind: "loading", label: "Checking your session…" };
  if (status === "unavailable") return { kind: "unavailable" };
  if (status === "anonymous") return { kind: "redirect", to: loginPathFor(input.pathname) };

  if (user.error) return { kind: "error", error: user.error };
  if (!user.data) return { kind: "loading", label: "Loading your account…" };
  if (requirement === "signed-in") return { kind: "allowed" };

  if (requirement === "super-admin") {
    if (user.data.platformRole === "super_admin") return { kind: "allowed" };
    // A failed membership load only makes the "go to" link less precise.
    return {
      kind: "denied",
      reason: "not-super-admin",
      home: getHomePath(user.data, memberships.data ?? null),
    };
  }

  if (memberships.error) return { kind: "error", error: memberships.error };
  if (!memberships.data) return { kind: "loading", label: "Loading your shops…" };
  if (memberships.data.length > 0) return { kind: "allowed" };
  return { kind: "denied", reason: "no-membership", home: getHomePath(user.data, []) };
}
