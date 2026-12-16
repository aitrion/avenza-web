"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { BrandWordmark } from "@/components/layout/brand-wordmark";
import { PlannedLabel } from "@/components/layout/planned-label";
import { isNavItemActive } from "@/components/layout/types";
import { cn } from "@/lib/utils";

import { customerNavItems } from "./nav-items";

/** Sticky top bar. Inline navigation from `md` up; phones use the bottom tab bar instead. */
export function CustomerHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-20 border-b bg-card pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" aria-label="AVENZA home" className="rounded-sm">
          <BrandWordmark />
        </Link>
        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {customerNavItems.map((item) => (
              <li key={item.label}>
                {item.status === "available" ? (
                  <Link
                    href={item.href}
                    aria-current={isNavItemActive(item, pathname) ? "page" : undefined}
                    className={cn(
                      "inline-flex min-h-10 items-center gap-2 rounded-md px-3 text-sm font-medium",
                      isNavItemActive(item, pathname)
                        ? "bg-accent text-navy"
                        : "hover:bg-accent hover:text-navy",
                    )}
                  >
                    <item.icon aria-hidden="true" className="size-4" />
                    {item.label}
                  </Link>
                ) : (
                  <span
                    aria-disabled="true"
                    className="inline-flex min-h-10 cursor-not-allowed items-center gap-2 px-3 text-sm text-muted-foreground"
                  >
                    <item.icon aria-hidden="true" className="size-4" />
                    {item.label}
                    <PlannedLabel />
                  </span>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
