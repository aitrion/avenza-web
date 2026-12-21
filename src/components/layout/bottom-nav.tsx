"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

import { SideNav } from "./side-nav";
import { isNavItemActive, type NavGroup, type NavItem } from "./types";

/** A bottom-bar entry. `raised` makes it the big round button in the middle (e.g. "New bill"). */
export type BottomNavItem = NavItem & { raised?: boolean };

interface BottomNavProps {
  label: string;
  items: readonly BottomNavItem[];
  /** When set, a "More" button opens a sheet with the full grouped navigation. */
  moreGroups?: readonly NavGroup[];
  /** Extra content at the bottom of the "More" sheet (e.g. sign out). */
  moreFooter?: ReactNode;
}

/**
 * Phone and tablet tab bar (jai-mata-di CustomerDashboard BottomBar): fixed,
 * safe-area aware, 44 px+ targets, an optional raised centre action and a "More"
 * sheet. Hidden from `lg`, where the sidebar takes over.
 */
export function BottomNav({ label, items, moreGroups, moreFooter }: BottomNavProps) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const columns = items.length + (moreGroups ? 1 : 0);

  return (
    <nav
      aria-label={label}
      data-bottom-nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgb(15_23_42/0.06)] backdrop-blur lg:hidden"
    >
      <ul
        className="mx-auto grid max-w-lg items-end"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {items.map((item) => (
          <li key={item.label}>
            <BottomNavEntry item={item} pathname={pathname} />
          </li>
        ))}
        {moreGroups ? (
          <li>
            <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
              <button
                type="button"
                onClick={() => setMoreOpen(true)}
                aria-haspopup="dialog"
                aria-expanded={moreOpen}
                className="relative flex min-h-14 w-full flex-col items-center justify-center gap-1 pt-2 pb-2 text-[11px] font-semibold text-slate-600"
              >
                <Menu aria-hidden="true" className="size-6" />
                More
              </button>
              <SheetContent
                side="bottom"
                className="max-h-[85dvh] overflow-y-auto rounded-t-3xl pb-[calc(1rem+env(safe-area-inset-bottom))]"
              >
                <SheetHeader className="pb-0">
                  <SheetTitle>{label}</SheetTitle>
                  <SheetDescription>All sections</SheetDescription>
                </SheetHeader>
                <div className="flex flex-col gap-4 px-4">
                  <SideNav
                    label={`${label} sections`}
                    groups={moreGroups}
                    onNavigate={() => setMoreOpen(false)}
                    className="shadow-none ring-0"
                  />
                  {moreFooter}
                </div>
              </SheetContent>
            </Sheet>
          </li>
        ) : null}
      </ul>
    </nav>
  );
}

function BottomNavEntry({ item, pathname }: { item: BottomNavItem; pathname: string }) {
  const planned = item.status === "planned";
  const active = !planned && isNavItemActive(item, pathname);

  const content = item.raised ? (
    <>
      <span
        className={cn(
          "flex size-14 items-center justify-center rounded-full text-white shadow-lg ring-4 ring-white",
          planned
            ? "bg-slate-300"
            : "bg-linear-to-br from-primary to-primary-dark shadow-sky-700/30",
        )}
      >
        <item.icon aria-hidden="true" className="size-7" />
      </span>
      <span>{item.label}</span>
    </>
  ) : (
    <>
      {active ? (
        <span aria-hidden="true" className="absolute top-0 h-0.5 w-8 rounded-full bg-primary" />
      ) : null}
      <item.icon aria-hidden="true" className="size-6" />
      <span>{item.label}</span>
    </>
  );

  const className = cn(
    "relative flex w-full flex-col items-center gap-1 pb-2 text-[11px] font-semibold",
    item.raised ? "-mt-6" : "min-h-14 justify-center pt-2",
    planned ? "cursor-not-allowed text-slate-500" : active ? "text-primary-dark" : "text-slate-600",
  );

  if (item.status === "planned") {
    return (
      <span aria-disabled="true" className={className}>
        {content}
        <span className="sr-only">(coming soon)</span>
      </span>
    );
  }
  return (
    <Link href={item.href} aria-current={active ? "page" : undefined} className={className}>
      {content}
    </Link>
  );
}
