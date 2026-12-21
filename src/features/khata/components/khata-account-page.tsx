"use client";

import { useQuery } from "@tanstack/react-query";
import { BookOpenCheck, UserRound } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { BackLink } from "@/components/layout/back-link";
import { PageHeader } from "@/components/layout/page-header";
import { LoadingState, PermissionDeniedState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { hasPermission, PERMISSIONS } from "@/features/auth/permissions";
import { customerHref, khataHref } from "@/features/billing/links";
import { customerQueries } from "@/features/customers/queries";
import { formatPhone } from "@/features/customers/schemas";
import { useActiveMembership } from "@/hooks/use-active-membership";

import { CustomerKhata } from "./customer-khata";

/** /business/[shopId]/khata/[customerId]: one customer's ledger. */
export function KhataAccountPage({ shopId, customerId }: { shopId: string; customerId: string }) {
  const { membership, memberships } = useActiveMembership();
  const can = (permission: string) => hasPermission(membership, permission);
  const customer = useQuery({
    ...customerQueries.detail(shopId, customerId),
    enabled: can(PERMISSIONS.customerView),
  });

  if (memberships === undefined) return <LoadingState label="Loading shop…" rows={6} />;
  if (!membership || !can(PERMISSIONS.khataView)) {
    return (
      <PermissionDeniedState
        title="You can't see this shop's khata"
        action={
          <Button asChild variant="outline">
            <Link href={`/business/${shopId}` as Route}>Back to the dashboard</Link>
          </Button>
        }
      />
    );
  }

  const name = customer.data?.name ?? "Customer khata";
  return (
    <div className="space-y-5">
      <BackLink href={khataHref(shopId)}>All khata accounts</BackLink>
      <PageHeader
        icon={BookOpenCheck}
        title={name}
        description={customer.data?.phone ? formatPhone(customer.data.phone) : "Khata ledger"}
        actions={
          can(PERMISSIONS.customerView) ? (
            <Button asChild variant="outline">
              <Link href={customerHref(shopId, customerId)}>
                <UserRound aria-hidden="true" />
                Customer profile
              </Link>
            </Button>
          ) : null
        }
      />
      <CustomerKhata
        shopId={shopId}
        customerId={customerId}
        canManage={can(PERMISSIONS.khataManage)}
      />
    </div>
  );
}
