"use client";

import type { Route } from "next";
import type { ReactNode } from "react";

import { StatusBadge } from "@/components/data/status-badge";
import { DashboardShell, IdentityCard } from "@/components/layout/dashboard-shell";
import { AccountMenu } from "@/features/auth/components/account-menu";
import { RequireAuth } from "@/features/auth/components/require-auth";

import { ActiveShopSlot } from "./active-shop-slot";
import { getBusinessNav } from "./nav-items";
import { useActiveMembership } from "@/hooks/use-active-membership";

const ROLE_LABEL = { owner: "Owner", employee: "Employee" } as const;

/** Business area: needs at least one shop membership (usability only; the API enforces). */
export function BusinessShell({ children }: { children: ReactNode }) {
  return (
    <RequireAuth requirement="shop-member" fullPage>
      <BusinessChrome>{children}</BusinessChrome>
    </RequireAuth>
  );
}

function BusinessChrome({ children }: { children: ReactNode }) {
  const { shopId, membership } = useActiveMembership();
  const { groups, bottom } = getBusinessNav(shopId);

  return (
    <DashboardShell
      areaLabel="Business"
      homeHref={shopId ? (`/business/${shopId}` as Route) : "/business"}
      identity={
        membership ? (
          <IdentityCard
            name={membership.shopName}
            detail={ROLE_LABEL[membership.role]}
            badge={
              membership.shopStatus !== "active" || !membership.shopValid ? (
                <StatusBadge tone="warning" icon={null} className="text-[10px]">
                  Inactive
                </StatusBadge>
              ) : null
            }
          />
        ) : null
      }
      groups={groups}
      bottomItems={bottom}
      headerSlot={<ActiveShopSlot />}
      userMenu={<AccountMenu />}
    >
      {children}
    </DashboardShell>
  );
}
