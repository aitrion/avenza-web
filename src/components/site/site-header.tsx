"use client";

import { LayoutDashboard, LogIn, Menu, X } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { BrandLogo } from "@/components/brand/brand-logo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { CartLink } from "@/features/cart/components/cart-link";
import { PinCodeButton } from "@/features/shops/components/pin-code-button";
import { useMe, useMemberships } from "@/features/auth/hooks";
import { getHomePath } from "@/features/auth/routing";
import { useSessionStatus } from "@/features/auth/session-store";
import { cn } from "@/lib/utils";

const NAV: ReadonlyArray<{ href: Route; label: string }> = [
  { href: "/", label: "Home" },
  { href: "/shops", label: "Shops" },
  { href: "/compare", label: "Compare prices" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

function isActive(href: string, pathname: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Public site header (jai-mata-di Header): sticky white bar, AVENZA logo, inline
 * nav from `lg`, and Sign in or Dashboard + Sign out depending on the session.
 * Phones get a menu button that opens the same links.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const status = useSessionStatus();
  const me = useMe();
  const memberships = useMemberships();

  const dashboardHref = me.data ? getHomePath(me.data, memberships.data ?? null) : "/account";
  const onDashboard = pathname === dashboardHref || pathname.startsWith(`${dashboardHref}/`);
  const signedIn = status === "authenticated";
  const checking = status === "restoring";

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-white/95 pt-[env(safe-area-inset-top)] shadow-sm backdrop-blur-lg">
      <div className="max-w-wrap flex h-16 items-center justify-between gap-3 container-px sm:h-20">
        <Link
          href="/"
          aria-label="AVENZA home"
          className="rounded-xl transition-transform hover:scale-[1.02] active:scale-95"
        >
          <BrandLogo compactOnPhone />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-5 lg:flex xl:gap-8">
          {NAV.map((item) => {
            const active = isActive(item.href, pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "nav-link py-2 text-sm font-semibold transition-colors hover:text-primary-dark",
                  active ? "text-primary-dark" : "text-muted-foreground",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <PinCodeButton />
          <CartLink />
          {checking ? (
            <Skeleton aria-hidden="true" className="h-10 w-28 rounded-xl" />
          ) : signedIn ? (
            <>
              {!onDashboard ? (
                <Button asChild>
                  <Link href={dashboardHref}>
                    <LayoutDashboard aria-hidden="true" />
                    {dashboardLabel(dashboardHref)}
                  </Link>
                </Button>
              ) : null}
              <SignOutButton />
            </>
          ) : (
            <>
              <Button asChild variant="ghost">
                <Link href="/register">Create account</Link>
              </Button>
              <Button asChild>
                <Link href="/login">
                  <LogIn aria-hidden="true" />
                  Sign in
                </Link>
              </Button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <PinCodeButton className="px-2.5" />
          <CartLink />
          {signedIn && !onDashboard ? (
            <Button asChild size="sm" className="h-10">
              <Link href={dashboardHref} aria-label={dashboardLabel(dashboardHref)}>
                <LayoutDashboard aria-hidden="true" />
                <span className="hidden min-[480px]:inline">Dashboard</span>
              </Link>
            </Button>
          ) : null}
          <button
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="site-mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
            className="inline-flex size-11 items-center justify-center rounded-xl border border-border bg-white text-primary-dark shadow-sm transition hover:bg-surface-2 active:scale-95"
          >
            {menuOpen ? (
              <X aria-hidden="true" className="size-6" />
            ) : (
              <Menu aria-hidden="true" className="size-6" />
            )}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <div
          id="site-mobile-menu"
          className="animate-in border-t border-border bg-white shadow-lg duration-200 fade-in slide-in-from-top-2 lg:hidden"
        >
          <nav aria-label="Main" className="max-w-wrap flex flex-col gap-1 container-px py-4">
            {NAV.map((item) => {
              const active = isActive(item.href, pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    "flex min-h-12 items-center rounded-xl px-4 font-semibold transition-colors",
                    active
                      ? "bg-accent text-primary-dark"
                      : "text-muted-foreground hover:bg-surface-2 hover:text-foreground",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="mt-3 flex flex-col gap-2 border-t border-border pt-4">
              {signedIn ? (
                <>
                  <Button asChild size="lg">
                    <Link href={dashboardHref} onClick={() => setMenuOpen(false)}>
                      <LayoutDashboard aria-hidden="true" />
                      {dashboardLabel(dashboardHref)}
                    </Link>
                  </Button>
                  <SignOutButton size="lg" />
                </>
              ) : (
                <>
                  <Button asChild size="lg">
                    <Link href="/login" onClick={() => setMenuOpen(false)}>
                      <LogIn aria-hidden="true" />
                      Sign in
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="outline">
                    <Link href="/register" onClick={() => setMenuOpen(false)}>
                      Create account
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}

function dashboardLabel(href: string): string {
  if (href.startsWith("/platform-admin")) return "Admin dashboard";
  if (href.startsWith("/business")) return "Business dashboard";
  return "My account";
}
