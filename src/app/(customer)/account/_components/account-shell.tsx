"use client";

import { BookOpenCheck, Home, Package, ReceiptText, Store, UserRound } from "lucide-react";
import type { ReactNode } from "react";

import { BottomNav, type BottomNavItem } from "@/components/layout/bottom-nav";
import { IdentityCard } from "@/components/layout/dashboard-shell";
import { SideNav } from "@/components/layout/side-nav";
import type { NavGroup } from "@/components/layout/types";
import {
  accountHref,
  myBillsHref,
  myKhataHref,
  myOrdersHref,
  profileHref,
} from "@/features/account/links";
import { useMe } from "@/features/auth/hooks";
import { shopsHref } from "@/features/marketplace/links";

/** Grouped like jai-mata-di's CustomerDashboard SIDEBAR. */
const GROUPS: readonly NavGroup[] = [
  { items: [{ status: "available", label: "Overview", icon: Home, href: accountHref }] },
  {
    label: "Shopping",
    items: [
      { status: "available", label: "Find shops", icon: Store, href: shopsHref },
      {
        status: "available",
        label: "My orders",
        icon: Package,
        href: myOrdersHref,
        matchPrefix: true,
      },
    ],
  },
  {
    label: "From your shops",
    items: [
      {
        status: "available",
        label: "Bills",
        icon: ReceiptText,
        href: myBillsHref,
        matchPrefix: true,
      },
      {
        status: "available",
        label: "Khata",
        icon: BookOpenCheck,
        href: myKhataHref,
        matchPrefix: true,
      },
    ],
  },
  {
    label: "Account",
    items: [{ status: "available", label: "Profile", icon: UserRound, href: profileHref }],
  },
];

const BOTTOM: readonly BottomNavItem[] = [
  { status: "available", label: "Overview", icon: Home, href: accountHref },
  { status: "available", label: "Orders", icon: Package, href: myOrdersHref, matchPrefix: true },
  { status: "available", label: "Bills", icon: ReceiptText, href: myBillsHref, matchPrefix: true },
  {
    status: "available",
    label: "Khata",
    icon: BookOpenCheck,
    href: myKhataHref,
    matchPrefix: true,
  },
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
      <BottomNav label="Account" items={BOTTOM} moreGroups={GROUPS} />
    </div>
  );
}
