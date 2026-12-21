"use client";

import { ArrowLeftRight, ScanBarcode, Store } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { hasPermission, PERMISSIONS } from "@/features/auth/permissions";
import { useActiveMembership } from "@/hooks/use-active-membership";

/**
 * Always shows which shop the screen acts on, so staff who belong to several
 * shops never work in the wrong one. The active shop comes from the URL.
 * Members who can bill also get a "New bill" shortcut (phones have it in the
 * bottom bar).
 */
export function ActiveShopSlot() {
  const { shopId, membership, memberships } = useActiveMembership();
  const pathname = usePathname();
  const canSwitch = (memberships?.length ?? 0) > 1;
  const newBillPath = shopId ? `/business/${shopId}/bills/new` : null;
  const showNewBill =
    newBillPath !== null &&
    pathname !== newBillPath &&
    hasPermission(membership, PERMISSIONS.billCreate);

  return (
    <div className="flex min-w-0 items-center gap-2">
      <p className="flex min-w-0 items-center gap-2 rounded-xl bg-accent px-3 py-1.5 text-sm">
        <Store aria-hidden="true" className="size-4 shrink-0 text-primary-dark" />
        <span className="sr-only sm:not-sr-only sm:text-muted-foreground">Active shop:</span>
        <span className="truncate font-semibold text-foreground">
          {membership?.shopName ?? (shopId ? "Unknown shop" : "None selected")}
        </span>
      </p>
      {canSwitch && shopId ? (
        <Link
          href="/business"
          className="hidden min-h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-primary-dark hover:bg-accent md:inline-flex"
        >
          <ArrowLeftRight aria-hidden="true" className="size-4" />
          Switch
        </Link>
      ) : null}
      {showNewBill ? (
        <Link
          href={newBillPath as Route}
          className="hidden min-h-9 shrink-0 items-center gap-1.5 rounded-xl bg-linear-to-br from-primary to-primary-dark px-3 text-sm font-semibold text-white shadow-brand transition hover:-translate-y-px sm:inline-flex"
        >
          <ScanBarcode aria-hidden="true" className="size-4" />
          New bill
        </Link>
      ) : null}
    </div>
  );
}
