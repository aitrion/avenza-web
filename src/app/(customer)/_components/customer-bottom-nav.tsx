"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { isNavItemActive } from "@/components/layout/types";
import { cn } from "@/lib/utils";

import { customerNavItems } from "./nav-items";

/** Phone tab bar: large touch targets, respects the home-indicator safe area. */
export function CustomerBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-4">
        {customerNavItems.map((item) => {
          const itemClass = "flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs";
          if (item.status === "planned") {
            return (
              <li key={item.label}>
                <span
                  aria-disabled="true"
                  className={cn(itemClass, "cursor-not-allowed text-muted-foreground")}
                >
                  <item.icon aria-hidden="true" className="size-5" />
                  <span>{item.label}</span>
                  <span className="text-[0.625rem] leading-none">Planned</span>
                </span>
              </li>
            );
          }
          const active = isNavItemActive(item, pathname);
          return (
            <li key={item.label}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(itemClass, active ? "font-semibold text-primary" : "text-foreground")}
              >
                <item.icon aria-hidden="true" className="size-5" />
                <span>{item.label}</span>
                {active ? (
                  <span aria-hidden="true" className="mt-0.5 h-0.5 w-6 rounded-full bg-primary" />
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
