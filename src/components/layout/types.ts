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
}

/** A navigation entry for a section that is not built yet: shown, but not interactive. */
export interface PlannedNavItem {
  status: "planned";
  label: string;
  icon: LucideIcon;
}

export type NavItem = AvailableNavItem | PlannedNavItem;

export function isNavItemActive(item: AvailableNavItem, pathname: string): boolean {
  if (pathname === item.href) return true;
  return item.matchPrefix === true && pathname.startsWith(`${item.href}/`);
}
