"use client";

import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { BrandLogo } from "@/components/brand/brand-logo";

import { BottomNav, type BottomNavItem } from "./bottom-nav";
import { SideNav } from "./side-nav";
import type { NavGroup } from "./types";

interface DashboardShellProps {
  /** Area name, e.g. "Business" or "Platform admin". Labels the logo chip and the nav landmarks. */
  areaLabel: string;
  /** Where the logo links to. */
  homeHref: Route;
  /** Card at the top of the sidebar: who is signed in / which shop is active. */
  identity?: ReactNode;
  groups: readonly NavGroup[];
  bottomItems: readonly BottomNavItem[];
  /** Middle of the top bar, e.g. the active-shop indicator. */
  headerSlot?: ReactNode;
  /** Right of the top bar, e.g. the account menu. */
  userMenu?: ReactNode;
  /** Bottom of the sidebar (help card). */
  sidebarFooter?: ReactNode;
  /** Bottom of the phone "More" sheet (sign out). */
  moreFooter?: ReactNode;
  children: ReactNode;
}

/**
 * Shell for the business and platform-admin areas, in the jai-mata-di dashboard
 * look: light sky-to-slate background, sticky white top bar, a grouped sidebar
 * card on laptops (`lg`+) and a bottom tab bar with a "More" sheet on phones and
 * tablets.
 */
export function DashboardShell({
  areaLabel,
  homeHref,
  identity,
  groups,
  bottomItems,
  headerSlot,
  userMenu,
  sidebarFooter,
  moreFooter,
  children,
}: DashboardShellProps) {
  return (
    <div className="min-h-dvh bg-linear-to-b from-sky-50/60 via-slate-50 to-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 pt-[env(safe-area-inset-top)] shadow-sm backdrop-blur-lg">
        <div className="max-w-wrap flex h-16 items-center justify-between gap-3 container-px">
          <Link href={homeHref} aria-label={`AVENZA ${areaLabel} home`} className="rounded-xl">
            <BrandLogo area={areaLabel} compactOnPhone />
          </Link>
          <div className="flex min-w-0 flex-1 items-center justify-end gap-2 sm:gap-3">
            {headerSlot}
            {userMenu}
          </div>
        </div>
      </header>

      <div className="max-w-wrap container-px pt-4 pb-8 sm:pt-6 lg:flex lg:items-start lg:gap-8 lg:pt-8 lg:pb-12">
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-24 space-y-4">
            {identity}
            <SideNav label={areaLabel} groups={groups} />
            {sidebarFooter}
          </div>
        </aside>
        <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 outline-none">
          {children}
        </main>
      </div>

      <BottomNav
        label={areaLabel}
        items={bottomItems}
        moreGroups={groups}
        moreFooter={
          <>
            {identity ? <div className="lg:hidden">{identity}</div> : null}
            {moreFooter}
          </>
        }
      />
    </div>
  );
}

/** Sidebar identity card: brand tile with an initial, a name and a detail line. */
export function IdentityCard({
  name,
  detail,
  badge,
}: {
  name: string;
  detail?: ReactNode;
  badge?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-card p-3 shadow-sm ring-1 ring-slate-200/80">
      <span
        aria-hidden="true"
        className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary to-primary-dark text-lg font-bold text-white"
      >
        {name.trim().charAt(0).toUpperCase() || "?"}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-foreground">{name}</p>
        {detail ? <div className="truncate text-xs text-muted-foreground">{detail}</div> : null}
      </div>
      {badge}
    </div>
  );
}
