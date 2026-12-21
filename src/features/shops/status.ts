import { daysBetween } from "@/lib/format/date";

import type { ShopSummary } from "./schemas";

/** Matches the admin dashboard's "expiring soon" window (≤ 30 days). */
export const EXPIRING_SOON_DAYS = 30;

export type ShopLifecycle =
  | { kind: "suspended" }
  | { kind: "expired" }
  | { kind: "upcoming"; startsIn: number }
  | { kind: "expiring"; daysLeft: number }
  | { kind: "active" };

/**
 * Where a shop stands for display (D8). `status` and `isExpired` come from the
 * server and win; the day counts are presentation only and the backend decides
 * access.
 */
export function getShopLifecycle(
  shop: Pick<ShopSummary, "status" | "isExpired" | "validFrom" | "validTo">,
  today: string,
): ShopLifecycle {
  if (shop.status === "suspended") return { kind: "suspended" };
  if (shop.isExpired) return { kind: "expired" };
  const startsIn = daysBetween(today, shop.validFrom);
  if (startsIn !== null && startsIn > 0) return { kind: "upcoming", startsIn };
  const daysLeft = daysBetween(today, shop.validTo);
  if (daysLeft !== null && daysLeft >= 0 && daysLeft <= EXPIRING_SOON_DAYS) {
    return { kind: "expiring", daysLeft };
  }
  return { kind: "active" };
}

export function lifecycleLabel(lifecycle: ShopLifecycle): string {
  switch (lifecycle.kind) {
    case "suspended":
      return "Suspended";
    case "expired":
      return "Expired";
    case "upcoming":
      return `Starts in ${lifecycle.startsIn} day${lifecycle.startsIn === 1 ? "" : "s"}`;
    case "expiring":
      if (lifecycle.daysLeft === 0) return "Expires today";
      return `Expires in ${lifecycle.daysLeft} day${lifecycle.daysLeft === 1 ? "" : "s"}`;
    case "active":
      return "Active";
  }
}
