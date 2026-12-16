"use client";

import type { ReactNode } from "react";

import { SidebarShell } from "@/components/layout/sidebar-shell";

import { ActiveShopSlot } from "./active-shop-slot";
import { businessNavItems } from "./nav-items";

/** Client wrapper: nav items hold icon components, which cannot cross the server/client boundary as props. */
export function BusinessShell({ children }: { children: ReactNode }) {
  return (
    <SidebarShell areaLabel="Business" navItems={businessNavItems} headerSlot={<ActiveShopSlot />}>
      {children}
    </SidebarShell>
  );
}
