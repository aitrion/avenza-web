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
import type { NavGroup, NavItem } from "@/components/layout/types";
import { hasPermission, PERMISSIONS } from "@/features/auth/permissions";
import type { Membership } from "@/features/auth/schemas";

/** A nav item shown only to members holding any of `anyOf`. */
type Gated<T> = T & { anyOf: readonly string[] };

function visible<T>(
  items: readonly Gated<T>[],
  membership: Pick<Membership, "permissions"> | undefined,
): T[] {
  return items
    .filter(({ anyOf }) => anyOf.some((permission) => hasPermission(membership, permission)))
    .map(({ anyOf: _anyOf, ...item }) => item as T);
}

const BILLS = [PERMISSIONS.billViewOwn, PERMISSIONS.billViewAll];

/**
 * Business navigation, grouped like the V1 plan's owner sections and filtered
 * by the active membership's permissions (D1; usability only, the API
 * authorises). Shop-scoped sections live under /business/[shopId]/…. Online
 * orders (M6) need order.view; reports (M5) need report.view, which only
 * owners have. Without
 * an active shop only "Your shops" is offered.
 */
export function getBusinessNav(
  shopId: string | null,
  membership: Pick<Membership, "permissions"> | undefined,
): { groups: NavGroup[]; bottom: BottomNavItem[] } {
  const yourShops = {
    status: "available",
    label: "Your shops",
    icon: Store,
    href: "/business",
  } as const satisfies NavItem;

  if (!shopId || !membership) {
    return {
      groups: [{ items: [yourShops] }],
      bottom: [{ status: "available", label: "Shops", icon: Store, href: "/business" }],
    };
  }

  const base = `/business/${shopId}`;
  const dashboard = {
    status: "available",
    label: "Dashboard",
    icon: LayoutDashboard,
    href: base as Route,
  } as const satisfies NavItem;

  const bills = {
    status: "available",
    label: "Bills",
    icon: ReceiptText,
    href: `${base}/bills` as Route,
    matchPrefix: true,
    exclude: [`${base}/bills/new`],
  } as const satisfies NavItem;
  const khata = {
    status: "available",
    label: "Khata",
    icon: BookOpenCheck,
    href: `${base}/khata` as Route,
    matchPrefix: true,
  } as const satisfies NavItem;

  const sections: { label: string; items: Gated<NavItem>[] }[] = [
    {
      label: "Sell",
      items: [
        {
          status: "available",
          label: "New bill",
          icon: ScanBarcode,
          href: `${base}/bills/new` as Route,
          anyOf: [PERMISSIONS.billCreate],
        },
        { ...bills, anyOf: BILLS },
        {
          status: "available",
          label: "Customers",
          icon: Users,
          href: `${base}/customers` as Route,
          matchPrefix: true,
          anyOf: [PERMISSIONS.customerView],
        },
        { ...khata, anyOf: [PERMISSIONS.khataView] },
      ],
    },
    {
      label: "Stock",
      items: [
        {
          status: "available",
          label: "Products",
          icon: Package,
          href: `${base}/products` as Route,
          matchPrefix: true,
          anyOf: [PERMISSIONS.catalogView],
        },
        {
          status: "available",
          label: "Inventory",
          icon: Boxes,
          href: `${base}/inventory` as Route,
          matchPrefix: true,
          anyOf: [PERMISSIONS.inventoryView],
        },
      ],
    },
    {
      label: "Online",
      items: [
        {
          status: "available",
          label: "Orders",
          icon: ClipboardList,
          href: `${base}/orders` as Route,
          matchPrefix: true,
          anyOf: [PERMISSIONS.orderView],
        },
      ],
    },
    {
      label: "Your shop",
      items: [
        {
          status: "available",
          label: "Employees",
          icon: UserCog,
          href: `${base}/employees` as Route,
          matchPrefix: true,
          anyOf: [PERMISSIONS.staffView],
        },
        {
          status: "available",
          label: "Reports",
          icon: BarChart3,
          href: `${base}/reports` as Route,
          matchPrefix: true,
          anyOf: [PERMISSIONS.reportView],
        },
        {
          status: "available",
          label: "Shop settings",
          icon: Settings,
          href: `${base}/settings` as Route,
          matchPrefix: true,
          anyOf: [PERMISSIONS.shopView],
        },
      ],
    },
  ];

  const groups: NavGroup[] = [
    { items: [dashboard, yourShops] },
    ...sections
      .map(({ label, items }) => ({ label, items: visible(items, membership) }))
      .filter((group) => group.items.length > 0),
  ];

  const bottom: BottomNavItem[] = [
    dashboard,
    ...visible<BottomNavItem>(
      [
        { ...bills, anyOf: BILLS },
        {
          status: "available",
          label: "New bill",
          icon: ScanBarcode,
          href: `${base}/bills/new` as Route,
          raised: true,
          anyOf: [PERMISSIONS.billCreate],
        },
        { ...khata, anyOf: [PERMISSIONS.khataView] },
      ],
      membership,
    ),
  ];

  return { groups, bottom };
}
