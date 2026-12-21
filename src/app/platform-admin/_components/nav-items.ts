import { History, LayoutDashboard, Settings, Store, Users } from "lucide-react";

import type { BottomNavItem } from "@/components/layout/bottom-nav";
import type { NavGroup } from "@/components/layout/types";

/** Platform-admin navigation (V1 plan §1). */
export const platformAdminNavGroups: readonly NavGroup[] = [
  {
    items: [
      { status: "available", label: "Dashboard", icon: LayoutDashboard, href: "/platform-admin" },
    ],
  },
  {
    label: "Manage",
    items: [
      {
        status: "available",
        label: "Shops",
        icon: Store,
        href: "/platform-admin/shops",
        matchPrefix: true,
      },
      {
        status: "available",
        label: "Customers",
        icon: Users,
        href: "/platform-admin/customers",
        matchPrefix: true,
      },
    ],
  },
  {
    label: "Platform",
    items: [
      { status: "available", label: "Settings", icon: Settings, href: "/platform-admin/settings" },
      { status: "available", label: "Audit log", icon: History, href: "/platform-admin/audit-log" },
    ],
  },
];

export const platformAdminBottomItems: readonly BottomNavItem[] = [
  { status: "available", label: "Dashboard", icon: LayoutDashboard, href: "/platform-admin" },
  {
    status: "available",
    label: "Shops",
    icon: Store,
    href: "/platform-admin/shops",
    matchPrefix: true,
  },
  {
    status: "available",
    label: "Customers",
    icon: Users,
    href: "/platform-admin/customers",
    matchPrefix: true,
  },
];
