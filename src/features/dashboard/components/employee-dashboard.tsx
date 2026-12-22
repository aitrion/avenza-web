"use client";

import { useQuery } from "@tanstack/react-query";
import { CalendarDays, IndianRupee, ReceiptText, ScanBarcode } from "lucide-react";
import Link from "next/link";

import { DashboardHero, KpiTile } from "@/components/dashboard";
import { EmptyState, LoadingState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import type { Membership } from "@/features/auth/schemas";
import { hasPermission, PERMISSIONS } from "@/features/auth/permissions";
import { RecentBillsCard } from "@/features/billing/components/recent-bills";
import { newBillHref } from "@/features/billing/links";
import { formatToday, todayIsoDate } from "@/lib/format/date";
import { formatPaise } from "@/lib/format/money";

import { dashboardQueries } from "../queries";
import { plural, SalesTrendCard } from "./dashboard-bits";
import { QuickActions } from "./quick-actions";

/**
 * The dashboard for members without report.view (employees): their own
 * figures from GET /shops/{shopId}/dashboard/me, never the shop's totals.
 * Without bill.create there are no own figures, so nothing is fetched.
 */
export function EmployeeDashboard({
  membership,
  greeting,
}: {
  membership: Membership;
  greeting: string;
}) {
  const shopId = membership.shopId;
  const canBill = hasPermission(membership, PERMISSIONS.billCreate);
  const mine = useQuery({ ...dashboardQueries.me(shopId), enabled: canBill });
  const today = mine.data?.today;

  return (
    <div className="space-y-4 sm:space-y-6">
      <DashboardHero
        eyebrow={greeting}
        title={canBill ? "Ready to bill" : "Your dashboard"}
        subtitle={`${membership.shopName} · ${formatToday()}`}
        actions={
          canBill ? (
            <Button asChild variant="white" size="xl">
              <Link href={newBillHref(shopId)}>
                <ScanBarcode aria-hidden="true" />
                New bill
              </Link>
            </Button>
          ) : null
        }
        aside={
          canBill ? (
            <>
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold tracking-wider text-white uppercase">
                  Your sales today
                </p>
                <span className="flex size-8 items-center justify-center rounded-lg bg-white/20">
                  <IndianRupee aria-hidden="true" className="size-4" />
                </span>
              </div>
              <p className="mt-2 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">
                {today ? formatPaise(today.salesPaise) : "…"}
              </p>
              <p className="mt-2 text-xs text-white sm:text-sm">
                {today
                  ? today.billCount
                    ? `${plural(today.billCount, "bill")} by you today`
                    : "No bills by you yet today"
                  : "Loading your figures…"}
              </p>
            </>
          ) : null
        }
      />

      {canBill ? (
        <QueryState
          query={mine}
          errorTitle="We couldn't load your figures"
          loading={<LoadingState label="Loading your figures…" rows={6} />}
        >
          {(data) => (
            <>
              <section
                aria-label="Your sales summary"
                className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4"
              >
                <KpiTile
                  delay={60}
                  tone="sky"
                  label="Your bills today"
                  value={data.today.billCount.toLocaleString("en-IN")}
                  icon={ReceiptText}
                  sub={`${formatPaise(data.today.salesPaise)} billed`}
                />
                <KpiTile
                  delay={110}
                  tone="indigo"
                  label="Your sales this month"
                  value={formatPaise(data.month.salesPaise)}
                  icon={CalendarDays}
                  sub={data.month.billCount ? plural(data.month.billCount, "bill") : "No bills yet"}
                />
              </section>
              <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
                <SalesTrendCard
                  className="lg:col-span-2"
                  delay={160}
                  daily={data.daily}
                  title="Your sales"
                  hint="Last 14 days, bills you created"
                />
                <QuickActions membership={membership} delay={210} />
              </div>
              <RecentBillsCard
                delay={260}
                shopId={shopId}
                bills={data.recentBills}
                title="Your recent bills"
                today={todayIsoDate()}
                emptyAction={
                  <Button asChild>
                    <Link href={newBillHref(shopId)}>
                      <ScanBarcode aria-hidden="true" />
                      Create a bill
                    </Link>
                  </Button>
                }
              />
            </>
          )}
        </QueryState>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
          <EmptyState
            className="lg:col-span-2"
            icon={ReceiptText}
            title="No sales figures for you here"
            description="Your own sales appear here once the shop owner lets you create bills."
          />
          <QuickActions membership={membership} />
        </div>
      )}
    </div>
  );
}
