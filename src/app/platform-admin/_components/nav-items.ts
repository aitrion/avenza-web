import { LayoutDashboard, Settings, Store, Users } from "lucide-react";

import type { BottomNavItem } from "@/components/layout/bottom-nav";
import type { NavGroup } from "@/components/layout/types";

/** Platform-admin navigation (V1 plan §1). Shops, customers and settings arrive in M2. */
export const platformAdminNavGroups: readonly NavGroup[] = [
  {
    items: [
      { status: "available", label: "Dashboard", icon: LayoutDashboard, href: "/platform-admin" },
    ],
  },
  {
    label: "Manage",
    items: [
      { status: "planned", label: "Shops", icon: Store },
      { status: "planned", label: "Customers", icon: Users },
    ],
  },
  {
    label: "Platform",
    items: [{ status: "planned", label: "Settings", icon: Settings }],
  },
];

export const platformAdminBottomItems: readonly BottomNavItem[] = [
  { status: "available", label: "Dashboard", icon: LayoutDashboard, href: "/platform-admin" },
  { status: "planned", label: "Shops", icon: Store },
  { status: "planned", label: "Customers", icon: Users },
];
