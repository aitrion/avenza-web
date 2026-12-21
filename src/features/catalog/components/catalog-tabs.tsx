"use client";

import type { Route } from "next";
import Link from "next/link";

import { cn } from "@/lib/utils";

/** Products | Categories, as links (each is its own page and URL). */
export function CatalogTabs({
  shopId,
  current,
}: {
  shopId: string;
  current: "products" | "categories";
}) {
  const tabs = [
    { key: "products", label: "Products", href: `/business/${shopId}/products` },
    { key: "categories", label: "Categories", href: `/business/${shopId}/products/categories` },
  ] as const;
  return (
    <nav
      aria-label="Catalogue sections"
      className="-mx-1 flex max-w-full gap-1 overflow-x-auto rounded-2xl bg-card p-1 shadow-sm ring-1 ring-slate-200/80 sm:w-fit"
    >
      {tabs.map((tab) => {
        const active = tab.key === current;
        return (
          <Link
            key={tab.key}
            href={tab.href as Route}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex min-h-10 shrink-0 items-center rounded-xl px-4 text-sm font-semibold whitespace-nowrap transition",
              active
                ? "bg-linear-to-br from-primary to-primary-dark text-white shadow-brand"
                : "text-slate-600 hover:bg-surface-2 hover:text-foreground",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function productHref(shopId: string, productId: string): Route {
  return `/business/${shopId}/products/${productId}` as Route;
}

export function editProductHref(shopId: string, productId: string): Route {
  return `/business/${shopId}/products/${productId}/edit` as Route;
}

export function newProductHref(shopId: string): Route {
  return `/business/${shopId}/products/new` as Route;
}
