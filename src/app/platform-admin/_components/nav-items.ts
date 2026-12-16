import { BarChart3, CreditCard, LayoutDashboard, ScrollText, Store, Users } from "lucide-react";

import type { NavItem } from "@/components/layout/types";

/** Platform-admin navigation (blueprint §8, Super Admin web console). */
export const platformAdminNavItems: readonly NavItem[] = [
  { status: "available", label: "Overview", icon: LayoutDashboard, href: "/platform-admin" },
  { status: "planned", label: "Shops", icon: Store },
  { status: "planned", label: "Users", icon: Users },
  { status: "planned", label: "Plans", icon: CreditCard },
  { status: "planned", label: "Reports", icon: BarChart3 },
  { status: "planned", label: "Audit logs", icon: ScrollText },
];
