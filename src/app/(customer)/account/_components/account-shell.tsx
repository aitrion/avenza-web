"use client";

import { BookOpenCheck, Home, Package, ReceiptText, Store } from "lucide-react";
import type { ReactNode } from "react";

import { BottomNav, type BottomNavItem } from "@/components/layout/bottom-nav";
import { IdentityCard } from "@/components/layout/dashboard-shell";
import { SideNav } from "@/components/layout/side-nav";
import type { NavGroup } from "@/components/layout/types";
import { useMe } from "@/features/auth/hooks";

/** Grouped like jai-mata-di's CustomerDashboard SIDEBAR. Bills, khata and orders land in M6. */
const GROUPS: readonly NavGroup[] = [
  { items: [{ status: "available", label: "Overview", icon: Home, href: "/account" }] },
  {
    label: "Shopping",
    items: [
      { status: "available", label: "Find shops", icon: Store, href: "/shops" },
      { status: "planned", label: "My orders", icon: Package },
    ],
  },
  {
    label: "From your shops",
    items: [
      { status: "planned", label: "Bills", icon: ReceiptText },
      { status: "planned", label: "Khata", icon: BookOpenCheck },
    ],
  },
];

const BOTTOM: readonly BottomNavItem[] = [
  { status: "available", label: "Overview", icon: Home, href: "/account" },
  { status: "available", label: "Shops", icon: Store, href: "/shops" },
  { status: "planned", label: "Bills", icon: ReceiptText },
  { status: "planned", label: "Khata", icon: BookOpenCheck },
];

/** Customer account layout: sidebar on laptops, bottom tab bar on phones and tablets. */
export function AccountShell({ children }: { children: ReactNode }) {
  const me = useMe();
  return (
    <div className="bg-linear-to-b from-sky-50/60 via-slate-50 to-slate-50">
      <div className="max-w-wrap container-px pt-4 pb-8 sm:pt-6 lg:flex lg:items-start lg:gap-8 lg:pt-8 lg:pb-12">
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-28 space-y-4">
            {me.data ? (
              <IdentityCard name={me.data.name || me.data.email} detail={me.data.email} />
            ) : null}
            <SideNav label="Account" groups={GROUPS} />
          </div>
        </aside>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
      <BottomNav label="Account" items={BOTTOM} />
    </div>
  );
}
