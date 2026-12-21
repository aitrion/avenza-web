"use client";

import {
  BookOpenCheck,
  Boxes,
  ClipboardList,
  IndianRupee,
  Package,
  ReceiptText,
  ScanBarcode,
  Settings,
  TriangleAlert,
  UserCog,
  Users,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { Route } from "next";
import Link from "next/link";

import { CardTitle, DashCard, DashboardHero, KpiTile, ShortcutTile } from "@/components/dashboard";
import { ComingSoon } from "@/components/layout/coming-soon";
import { LoadingState, PermissionDeniedState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { useMe } from "@/features/auth/hooks";
import { RecentBills } from "@/features/billing/components/recent-bills";
import { billsHref, customersHref, khataHref, newBillHref } from "@/features/billing/links";
import { khataQueries } from "@/features/khata/queries";
import { hasPermission, PERMISSIONS } from "@/features/auth/permissions";
import { inventoryQueries } from "@/features/inventory/queries";
import { useActiveMembership } from "@/hooks/use-active-membership";
import { firstName, formatToday, greeting } from "@/lib/format/date";
import { formatPaise } from "@/lib/format/money";

const SOON = "Live with the shop dashboard";

/**
 * /business/[shopId] in the jai-mata-di AdminDashboard layout. Sales figures read
 * "—" until the dashboard aggregates arrive in M5; low stock (M3), pending
 * khata, recent bills and the selling shortcuts (M4) are live.
 */
export function ShopDashboard() {
  const me = useMe();
  const { shopId, membership, memberships } = useActiveMembership();
  const canViewInventory = hasPermission(membership, PERMISSIONS.inventoryView);
  const canBill = hasPermission(membership, PERMISSIONS.billCreate);
  const canViewBills =
    hasPermission(membership, PERMISSIONS.billViewAll) ||
    hasPermission(membership, PERMISSIONS.billViewOwn);
  const canViewCustomers = hasPermission(membership, PERMISSIONS.customerView);
  const canViewKhata = hasPermission(membership, PERMISSIONS.khataView);
  const khata = useQuery({
    ...khataQueries.summary(shopId ?? ""),
    enabled: Boolean(shopId) && canViewKhata,
  });
  const stock = useQuery({
    ...inventoryQueries.summary(shopId ?? ""),
    enabled: Boolean(shopId) && canViewInventory,
  });

  if (memberships === undefined) return <LoadingState label="Loading shop…" rows={6} />;
  if (!membership) {
    return (
      <PermissionDeniedState
        title="You don't have access to this shop"
        description="You're not a member of this shop, or your access was removed."
        action={
          <Button asChild variant="outline">
            <Link href="/business">See your shops</Link>
          </Button>
        }
      />
    );
  }

  const name = firstName(me.data?.name ?? "");

  return (
    <div className="space-y-4 sm:space-y-6">
      <DashboardHero
        eyebrow={`${greeting()}${name ? `, ${name}` : ""} 👋`}
        title="Business dashboard"
        subtitle={`${membership.shopName} · ${formatToday()}`}
        actions={
          canBill ? (
            <Button asChild variant="white" size="lg">
              <Link href={newBillHref(membership.shopId)}>
                <ScanBarcode aria-hidden="true" />
                New bill
              </Link>
            </Button>
          ) : null
        }
        aside={
          <>
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold tracking-wider text-white uppercase">
                Today&apos;s sales
              </p>
              <span className="flex size-8 items-center justify-center rounded-lg bg-white/20">
                <IndianRupee aria-hidden="true" className="size-4" />
              </span>
            </div>
            <p className="mt-2 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">—</p>
            <p className="mt-2 text-xs text-white sm:text-sm">{SOON}</p>
          </>
        }
      />

      <section aria-label="Shop summary" className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
        <KpiTile
          delay={60}
          tone="sky"
          label="Bills today"
          value="—"
          icon={ReceiptText}
          sub={SOON}
        />
        <KpiTile delay={110} tone="violet" label="Customers" value="—" icon={Users} sub={SOON} />
        <KpiTile
          delay={160}
          tone="amber"
          label="Pending khata"
          value={khata.data ? formatPaise(khata.data.totalPendingPaise) : "—"}
          icon={BookOpenCheck}
          sub={
            khata.data ? (
              <Link
                href={khataHref(membership.shopId)}
                className="font-semibold text-primary-dark hover:underline"
              >
                {khata.data.customersWithDue.toLocaleString("en-IN")} customers with due · View
              </Link>
            ) : canViewKhata ? (
              "Loading…"
            ) : (
              "Needs khata access"
            )
          }
        />
        <KpiTile
          delay={210}
          tone="rose"
          label="Low stock"
          value={
            stock.data
              ? (stock.data.lowStockCount + stock.data.outOfStockCount).toLocaleString("en-IN")
              : "—"
          }
          icon={TriangleAlert}
          sub={
            stock.data ? (
              <Link
                href={`/business/${membership.shopId}/inventory?stock=low` as Route}
                className="font-semibold text-primary-dark hover:underline"
              >
                {stock.data.outOfStockCount.toLocaleString("en-IN")} out of stock · View
              </Link>
            ) : canViewInventory ? (
              "Loading…"
            ) : (
              "Needs stock access"
            )
          }
        />
      </section>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
        {canViewBills ? (
          <RecentBills shopId={membership.shopId} className="lg:col-span-2" />
        ) : (
          <ComingSoon
            className="lg:col-span-2"
            icon={ReceiptText}
            title="Recent bills"
            description="Your latest bills, with customer, amount and payment status."
            plannedFor="Ask the shop owner for access to bills."
          />
        )}
        <DashCard delay={300}>
          <CardTitle title="Quick actions" hint="Jump straight to work" />
          <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-2">
            {canBill ? (
              <ShortcutTile
                title="New bill"
                meta="Scan and bill"
                icon={ScanBarcode}
                href={newBillHref(membership.shopId)}
              />
            ) : null}
            {canViewBills ? (
              <ShortcutTile
                title="Bills"
                meta="Print and share"
                icon={ReceiptText}
                tone="indigo"
                href={billsHref(membership.shopId)}
              />
            ) : null}
            {hasPermission(membership, PERMISSIONS.catalogView) ? (
              <ShortcutTile
                title="Products"
                meta="Prices, GST, codes"
                icon={Package}
                tone="sky"
                href={`/business/${membership.shopId}/products` as Route}
              />
            ) : null}
            {canViewInventory ? (
              <ShortcutTile
                title="Inventory"
                meta={
                  stock.data && stock.data.lowStockCount + stock.data.outOfStockCount > 0
                    ? `${(stock.data.lowStockCount + stock.data.outOfStockCount).toLocaleString("en-IN")} need stock`
                    : "Stock and movements"
                }
                warn={
                  stock.data !== undefined &&
                  stock.data.lowStockCount + stock.data.outOfStockCount > 0
                }
                icon={Boxes}
                tone="emerald"
                href={`/business/${membership.shopId}/inventory` as Route}
              />
            ) : null}
            {canViewCustomers ? (
              <ShortcutTile
                title="Customers"
                meta="Profiles and history"
                icon={Users}
                tone="violet"
                href={customersHref(membership.shopId)}
              />
            ) : null}
            {canViewKhata ? (
              <ShortcutTile
                title="Khata"
                meta="Dues and payments"
                icon={BookOpenCheck}
                tone="amber"
                href={khataHref(membership.shopId)}
              />
            ) : null}
            <ShortcutTile title="Orders" meta="Milestone 6" icon={ClipboardList} tone="orange" />
            {hasPermission(membership, PERMISSIONS.staffView) ? (
              <ShortcutTile
                title="Employees"
                meta="Team and permissions"
                icon={UserCog}
                tone="indigo"
                href={`/business/${membership.shopId}/employees` as Route}
              />
            ) : null}
            {hasPermission(membership, PERMISSIONS.shopView) ? (
              <ShortcutTile
                title="Shop settings"
                meta="Profile, GST, payments"
                icon={Settings}
                tone="sky"
                href={`/business/${membership.shopId}/settings` as Route}
              />
            ) : null}
          </div>
        </DashCard>
      </div>
    </div>
  );
}
