"use client";

import { ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";

import { DashboardShell, IdentityCard } from "@/components/layout/dashboard-shell";
import { AccountMenu } from "@/features/auth/components/account-menu";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { useMe } from "@/features/auth/hooks";

import { platformAdminBottomItems, platformAdminNavGroups } from "./nav-items";

/** Super Admin console: needs platformRole super_admin (usability only; the API enforces). */
export function PlatformAdminShell({ children }: { children: ReactNode }) {
  return (
    <RequireAuth requirement="super-admin" fullPage>
      <PlatformAdminChrome>{children}</PlatformAdminChrome>
    </RequireAuth>
  );
}

function PlatformAdminChrome({ children }: { children: ReactNode }) {
  const me = useMe();
  return (
    <DashboardShell
      areaLabel="Platform admin"
      homeHref="/platform-admin"
      identity={
        me.data ? <IdentityCard name={me.data.name || me.data.email} detail="Super Admin" /> : null
      }
      groups={platformAdminNavGroups}
      bottomItems={platformAdminBottomItems}
      headerSlot={
        <p className="hidden items-center gap-2 rounded-xl bg-amber-50 px-3 py-1.5 text-sm font-semibold text-amber-800 sm:flex">
          <ShieldCheck aria-hidden="true" className="size-4" />
          Platform administration
        </p>
      }
      userMenu={<AccountMenu />}
    >
      {children}
    </DashboardShell>
  );
}
