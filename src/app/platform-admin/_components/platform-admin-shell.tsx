"use client";

import { ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";

import { SidebarShell } from "@/components/layout/sidebar-shell";

import { platformAdminNavItems } from "./nav-items";

/** Client wrapper: nav items hold icon components, which cannot cross the server/client boundary as props. */
export function PlatformAdminShell({ children }: { children: ReactNode }) {
  return (
    <SidebarShell
      areaLabel="Platform admin"
      navItems={platformAdminNavItems}
      headerSlot={
        <p className="flex items-center gap-2 text-sm font-semibold text-navy">
          <ShieldCheck aria-hidden="true" className="size-4" />
          Platform administration
        </p>
      }
    >
      {children}
    </SidebarShell>
  );
}
