import type { LucideIcon } from "lucide-react";
import type { Route } from "next";

/** A navigation entry that links to a built page. */
export interface AvailableNavItem {
  status: "available";
  label: string;
  icon: LucideIcon;
  href: Route;
  /** Match child routes too (e.g. /business matches /business/<shopId>). Defaults to exact match. */
  matchPrefix?: boolean;
  /** Child routes that belong to another item (e.g. Bills excludes /bills/new, "New bill"). */
  exclude?: readonly string[];
}

/** A navigation entry for a section that is not built yet: shown with "Soon", not interactive. */
export interface PlannedNavItem {
  status: "planned";
  label: string;
  icon: LucideIcon;
}

export type NavItem = AvailableNavItem | PlannedNavItem;

/** Sidebar section (the CustomerDashboard SIDEBAR grouping). The first group usually has no label. */
export interface NavGroup {
  label?: string;
  items: readonly NavItem[];
}

export function isNavItemActive(item: AvailableNavItem, pathname: string): boolean {
  if (pathname === item.href) return true;
  if (item.exclude?.some((path) => pathname === path || pathname.startsWith(`${path}/`))) {
    return false;
  }
  return item.matchPrefix === true && pathname.startsWith(`${item.href}/`);
}
