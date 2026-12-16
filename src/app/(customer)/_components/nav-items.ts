import { Home, Package, ShoppingCart, User } from "lucide-react";

import type { NavItem } from "@/components/layout/types";

/** Customer navigation (blueprint §8). Planned items become links as their phase lands. */
export const customerNavItems: readonly NavItem[] = [
  { status: "available", label: "Home", icon: Home, href: "/" },
  { status: "planned", label: "Orders", icon: Package },
  { status: "planned", label: "Cart", icon: ShoppingCart },
  { status: "planned", label: "Profile", icon: User },
];
