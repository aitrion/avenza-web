import type { Route } from "next";
import Link from "next/link";

import { BrandLogo } from "@/components/brand/brand-logo";

const COLUMNS: ReadonlyArray<{
  title: string;
  links: ReadonlyArray<{ href: Route; label: string }>;
}> = [
  {
    title: "Explore",
    links: [
      { href: "/", label: "Home" },
      { href: "/shops", label: "Find shops" },
      { href: "/about", label: "About AVENZA" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "For customers",
    links: [
      { href: "/register", label: "Create an account" },
      { href: "/login", label: "Sign in" },
      { href: "/account", label: "My account" },
    ],
  },
  {
    title: "For shops",
    links: [
      { href: "/login", label: "Business sign in" },
      { href: "/contact", label: "Bring your shop online" },
      { href: "/status", label: "System status" },
    ],
  },
];

/** Public site footer (jai-mata-di Footer layout, AVENZA content). */
export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="relative mt-16 overflow-hidden border-t border-border bg-linear-to-b from-white via-surface-2 to-surface-2 py-10 text-sm sm:mt-20 sm:py-12">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute bottom-0 left-0 size-64 rounded-full bg-primary/5 blur-3xl sm:size-96" />
        <div className="absolute right-0 bottom-0 size-64 rounded-full bg-brand-secondary/5 blur-3xl sm:size-96" />
      </div>

      <div className="relative max-w-wrap container-px">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          <div className="flex flex-col gap-4">
            <BrandLogo />
            <p className="max-w-xs leading-relaxed text-muted-foreground">
              Your local shops, online. Shoppers find nearby shops and keep every bill in one
              account; shop owners run billing, stock and khata from one dashboard.
            </p>
          </div>
          {COLUMNS.map((column) => (
            <div key={column.title} className="flex flex-col">
              <p className="mb-3 border-b border-border pb-2 text-base font-bold text-foreground">
                {column.title}
              </p>
              <ul className="space-y-1">
                {column.links.map((link) => (
                  <li key={`${column.title}-${link.label}`}>
                    <Link
                      href={link.href}
                      className="group inline-flex min-h-10 items-center gap-2 font-medium text-foreground transition-colors hover:text-primary-dark"
                    >
                      <span
                        aria-hidden="true"
                        className="size-1.5 rounded-full bg-primary opacity-0 transition-opacity group-hover:opacity-100"
                      />
                      <span className="group-hover:underline">{link.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 text-center sm:flex-row sm:text-left">
          <p className="font-semibold text-foreground">© {year} AVENZA. All rights reserved.</p>
          <p className="text-muted-foreground">
            Billing, inventory and local shopping in one place.
          </p>
        </div>
      </div>
    </footer>
  );
}
