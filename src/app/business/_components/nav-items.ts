import {
  BarChart3,
  Boxes,
  ClipboardList,
  LayoutDashboard,
  Package,
  ScanBarcode,
  Settings,
  Store,
  UserCog,
  Users,
} from "lucide-react";

import type { NavItem } from "@/components/layout/types";

/**
 * Business navigation (blueprint §8). Shop-scoped sections will live under
 * /business/[shopId]/…, so they become links once a shop can be selected.
 */
export const businessNavItems: readonly NavItem[] = [
  { status: "available", label: "Shops", icon: Store, href: "/business", matchPrefix: true },
  { status: "planned", label: "Dashboard", icon: LayoutDashboard },
  { status: "planned", label: "POS billing", icon: ScanBarcode },
  { status: "planned", label: "Pickup orders", icon: ClipboardList },
  { status: "planned", label: "Products", icon: Package },
  { status: "planned", label: "Inventory", icon: Boxes },
  { status: "planned", label: "Customers", icon: Users },
  { status: "planned", label: "Employees", icon: UserCog },
  { status: "planned", label: "Reports", icon: BarChart3 },
  { status: "planned", label: "Settings", icon: Settings },
];
