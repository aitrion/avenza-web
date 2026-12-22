"use client";

import Link from "next/link";

import { LoadingState, PermissionDeniedState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { useMe } from "@/features/auth/hooks";
import { hasPermission, PERMISSIONS } from "@/features/auth/permissions";
import { EmployeeDashboard } from "@/features/dashboard/components/employee-dashboard";
import { OwnerDashboard } from "@/features/dashboard/components/owner-dashboard";
import { useActiveMembership } from "@/hooks/use-active-membership";
import { firstName, greeting } from "@/lib/format/date";

/**
 * /business/[shopId]: the owner dashboard for members with report.view
 * (GET …/dashboard), otherwise the employee dashboard with the member's own
 * figures (GET …/dashboard/me). Choosing by permission is for usability; the
 * API authorises both endpoints.
 */
export function ShopDashboard() {
  const me = useMe();
  const { membership, memberships } = useActiveMembership();

  if (memberships === undefined) return <LoadingState label="Loading shop…" rows={6} />;
  if (!membership) {
    return (
      <PermissionDeniedState
        title="You don't have access to this shop"
        description="You're not a member of this shop, or your access was removed."
        action={
          <Button asChild variant="outline">
            <Link href="/business">See your shops</Link>
          </Button>
        }
      />
    );
  }

  const name = firstName(me.data?.name ?? "");
  const hello = `${greeting()}${name ? `, ${name}` : ""} 👋`;

  return hasPermission(membership, PERMISSIONS.reportView) ? (
    <OwnerDashboard key={membership.shopId} membership={membership} greeting={hello} />
  ) : (
    <EmployeeDashboard key={membership.shopId} membership={membership} greeting={hello} />
  );
}
