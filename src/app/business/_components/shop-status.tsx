import { StatusBadge } from "@/components/data/status-badge";
import type { Membership } from "@/features/auth/schemas";

/** Whether staff can work in the shop right now (status active and inside its validity dates). */
export function isShopUsable(membership: Pick<Membership, "shopStatus" | "shopValid">): boolean {
  return membership.shopStatus === "active" && membership.shopValid;
}

/** Shop status as icon + text (D8: suspended, pending setup, outside validity dates). */
export function ShopStatusBadge({
  membership,
}: {
  membership: Pick<Membership, "shopStatus" | "shopValid">;
}) {
  if (membership.shopStatus === "suspended")
    return <StatusBadge tone="danger">Suspended</StatusBadge>;
  if (membership.shopStatus === "pending_setup") {
    return <StatusBadge tone="pending">Setup pending</StatusBadge>;
  }
  if (!membership.shopValid) return <StatusBadge tone="warning">Validity ended</StatusBadge>;
  return <StatusBadge tone="success">Active</StatusBadge>;
}
