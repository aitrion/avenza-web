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
import type { Route } from "next";
import Link from "next/link";

import { CardTitle, DashCard, DashboardHero, KpiTile, ShortcutTile } from "@/components/dashboard";
import { ComingSoon } from "@/components/layout/coming-soon";
import { LoadingState, PermissionDeniedState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { useMe } from "@/features/auth/hooks";
import { hasPermission, PERMISSIONS } from "@/features/auth/permissions";
import { firstName, formatToday, greeting } from "@/lib/format/date";

import { useActiveMembership } from "@/hooks/use-active-membership";

const SOON = "Live with the shop dashboard";

/**
 * /business/[shopId] in the jai-mata-di AdminDashboard layout. M1 has no shop data
 * yet, so the numbers read "—" and the shortcuts say "Soon"; the real dashboard
 * aggregates arrive in M5.
 */
export function ShopDashboard() {
  const me = useMe();
  const { membership, memberships } = useActiveMembership();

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
          <Button variant="white" disabled title="New bill arrives with billing (milestone 4)">
            <ScanBarcode aria-hidden="true" />
            New bill (soon)
          </Button>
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
          value="—"
          icon={BookOpenCheck}
          sub={SOON}
        />
        <KpiTile
          delay={210}
          tone="rose"
          label="Low stock"
          value="—"
          icon={TriangleAlert}
          sub={SOON}
        />
      </section>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
        <ComingSoon
          className="lg:col-span-2"
          icon={ReceiptText}
          title="Recent bills"
          description="Your latest bills, with customer, amount and payment status."
          plannedFor="Billing and A4 invoices arrive in milestone 4."
        />
        <DashCard delay={300}>
          <CardTitle title="Quick actions" hint="Jump straight to work" />
          <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-2">
            <ShortcutTile title="New bill" meta="Milestone 4" icon={ScanBarcode} />
            <ShortcutTile title="Bills" meta="Milestone 4" icon={ReceiptText} tone="indigo" />
            <ShortcutTile title="Products" meta="Milestone 3" icon={Package} tone="sky" />
            <ShortcutTile title="Inventory" meta="Milestone 3" icon={Boxes} tone="emerald" />
            <ShortcutTile title="Customers" meta="Milestone 4" icon={Users} tone="violet" />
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
