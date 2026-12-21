"use client";

import { useParams } from "next/navigation";

import { useMemberships } from "@/features/auth/hooks";
import type { Membership } from "@/features/auth/schemas";

/**
 * The shop in the URL (/business/[shopId]/…) and the signed-in user's membership
 * of it. The URL is the single source of the active shop, so deep links, refresh
 * and two tabs on two shops all behave.
 */
export function useActiveMembership(): {
  shopId: string | null;
  membership: Membership | undefined;
  memberships: Membership[] | undefined;
} {
  const params = useParams<{ shopId?: string }>();
  const shopId = typeof params.shopId === "string" ? params.shopId : null;
  const { data } = useMemberships();
  return {
    shopId,
    membership: shopId ? data?.find((item) => item.shopId === shopId) : undefined,
    memberships: data,
  };
}
