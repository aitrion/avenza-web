import {
  BarChart3,
  BookOpenCheck,
  Boxes,
  ClipboardList,
  LayoutDashboard,
  Package,
  ReceiptText,
  ScanBarcode,
  Settings,
  Store,
  UserCog,
  Users,
} from "lucide-react";
import type { Route } from "next";

import type { BottomNavItem } from "@/components/layout/bottom-nav";
import type { NavGroup } from "@/components/layout/types";

/**
 * Business navigation, grouped like the V1 plan's owner sections. Shop-scoped
 * sections live under /business/[shopId]/…; each becomes a link as its milestone
 * lands (bills and khata M4, products and inventory M3, orders M6, employees and
 * settings M2, reports M5).
 */
export function getBusinessNav(shopId: string | null): {
  groups: NavGroup[];
  bottom: BottomNavItem[];
} {
  const dashboard = shopId
    ? ({
        status: "available",
        label: "Dashboard",
        icon: LayoutDashboard,
        href: `/business/${shopId}` as Route,
      } as const)
    : ({ status: "planned", label: "Dashboard", icon: LayoutDashboard } as const);

  const groups: NavGroup[] = [
    {
      items: [
        dashboard,
        { status: "available", label: "Your shops", icon: Store, href: "/business" },
      ],
    },
    {
      label: "Sell",
      items: [
        { status: "planned", label: "New bill", icon: ScanBarcode },
        { status: "planned", label: "Bills", icon: ReceiptText },
        { status: "planned", label: "Customers", icon: Users },
        { status: "planned", label: "Khata", icon: BookOpenCheck },
      ],
    },
    {
      label: "Stock",
      items: [
        { status: "planned", label: "Products", icon: Package },
        { status: "planned", label: "Inventory", icon: Boxes },
      ],
    },
    {
      label: "Online",
      items: [{ status: "planned", label: "Orders", icon: ClipboardList }],
    },
    {
      label: "Your shop",
      items: [
        { status: "planned", label: "Employees", icon: UserCog },
        { status: "planned", label: "Reports", icon: BarChart3 },
        { status: "planned", label: "Shop settings", icon: Settings },
      ],
    },
  ];

  const bottom: BottomNavItem[] = [
    shopId ? dashboard : { status: "available", label: "Shops", icon: Store, href: "/business" },
    { status: "planned", label: "Bills", icon: ReceiptText },
    { status: "planned", label: "New bill", icon: ScanBarcode, raised: true },
    { status: "planned", label: "Khata", icon: BookOpenCheck },
  ];

  return { groups, bottom };
}
