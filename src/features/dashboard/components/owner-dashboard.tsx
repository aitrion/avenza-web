"use client";

import { useQuery } from "@tanstack/react-query";
import {
  BookOpenCheck,
  CalendarDays,
  ChartColumn,
  HandCoins,
  History,
  IndianRupee,
  ReceiptText,
  ScanBarcode,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { CardTitle, DashCard, DashboardHero, KpiTile } from "@/components/dashboard";
import { EmptyState, LoadingState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import type { Membership } from "@/features/auth/schemas";
import { hasPermission, PERMISSIONS } from "@/features/auth/permissions";
import { RecentBillsCard } from "@/features/billing/components/recent-bills";
import { khataHref, newBillHref } from "@/features/billing/links";
import { formatToday, todayIsoDate } from "@/lib/format/date";
import { formatPaise } from "@/lib/format/money";

import { dashboardQueries } from "../queries";
import type { ShopDashboard } from "../schemas";
import {
  LowStockCard,
  OrdersCard,
  plural,
  SalesTrendCard,
  TopCustomersCard,
  TopProductsCard,
  TrendChip,
} from "./dashboard-bits";
import { QuickActions } from "./quick-actions";

/**
 * The owner's dashboard (report.view) in the jai-mata-di AdminDashboard layout,
 * from GET /shops/{shopId}/dashboard only. Every figure is the server's.
 */
export function OwnerDashboard({
  membership,
  greeting,
}: {
  membership: Membership;
  greeting: string;
}) {
  const shopId = membership.shopId;
  const dashboard = useQuery(dashboardQueries.shop(shopId));
  const canBill = hasPermission(membership, PERMISSIONS.billCreate);
  const newBill = canBill ? (
    <Button asChild>
      <Link href={newBillHref(shopId)}>
        <ScanBarcode aria-hidden="true" />
        Create the first bill
      </Link>
    </Button>
  ) : undefined;
  const today = dashboard.data?.today;

  return (
    <div className="space-y-4 sm:space-y-6">
      <DashboardHero
        eyebrow={greeting}
        title="Business dashboard"
        subtitle={`${membership.shopName} · ${formatToday()}`}
        actions={
          canBill ? (
            <Button asChild variant="white" size="lg">
              <Link href={newBillHref(shopId)}>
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
            <p className="mt-2 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">
              {today ? formatPaise(today.salesPaise) : "…"}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-white sm:text-sm">
              {today && dashboard.data ? (
                <>
                  <span>{today.billCount ? plural(today.billCount, "bill") : "No sales yet"}</span>
                  <TrendChip
                    onDark
                    now={today.salesPaise}
                    before={dashboard.data.yesterday.salesPaise}
                    label="vs yesterday"
                  />
                </>
              ) : (
                <span>Loading today&apos;s figures…</span>
              )}
            </div>
          </>
        }
      />

      <QueryState
        query={dashboard}
        errorTitle="We couldn't load the dashboard"
        loading={<LoadingState label="Loading dashboard…" rows={8} />}
      >
        {(data) => <OwnerDashboardBody data={data} membership={membership} emptyAction={newBill} />}
      </QueryState>
    </div>
  );
}

function OwnerDashboardBody({
  data,
  membership,
  emptyAction,
}: {
  data: ShopDashboard;
  membership: Membership;
  emptyAction: ReactNode;
}) {
  const shopId = membership.shopId;
  const canViewOrders = hasPermission(membership, PERMISSIONS.orderView);
  const newShop = data.allTime.billCount === 0;
  return (
    <>
      <section
        aria-label="Sales summary"
        className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4"
      >
        <KpiTile
          delay={60}
          tone="sky"
          label="Bills today"
          value={data.today.billCount.toLocaleString("en-IN")}
          icon={ReceiptText}
          sub={`${formatPaise(data.today.salesPaise)} billed`}
        />
        <KpiTile
          delay={110}
          tone="emerald"
          label="Collected today"
          value={formatPaise(data.today.collectedPaise)}
          icon={HandCoins}
          sub="At the counter and from khata"
        />
        <KpiTile
          delay={160}
          tone="slate"
          label="Yesterday"
          value={formatPaise(data.yesterday.salesPaise)}
          icon={History}
          sub="Sales"
        />
        <KpiTile
          delay={210}
          tone="violet"
          label="This week"
          value={formatPaise(data.week.salesPaise)}
          icon={ChartColumn}
          sub={data.week.billCount ? plural(data.week.billCount, "bill") : "No sales yet"}
        />
      </section>
      <section aria-label="Shop summary" className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
        <KpiTile
          delay={240}
          tone="indigo"
          label="This month"
          value={formatPaise(data.month.salesPaise)}
          icon={CalendarDays}
          sub={
            <TrendChip
              now={data.month.salesPaise}
              before={data.lastMonthToDate.salesPaise}
              label="vs last month to date"
              fallback={
                data.month.billCount ? plural(data.month.billCount, "bill") : "No sales yet"
              }
            />
          }
        />
        <KpiTile
          delay={270}
          tone="orange"
          label="All-time sales"
          value={formatPaise(data.allTime.salesPaise)}
          icon={Wallet}
          sub={data.allTime.billCount ? plural(data.allTime.billCount, "bill") : "No sales yet"}
        />
        <KpiTile
          delay={300}
          tone="rose"
          label="Customers"
          value={data.customers.total.toLocaleString("en-IN")}
          icon={Users}
          sub={`${data.customers.newThisMonth.toLocaleString("en-IN")} new this month`}
        />
        <KpiTile
          delay={330}
          tone="amber"
          label="Pending khata"
          value={formatPaise(data.khata.totalPendingPaise)}
          icon={BookOpenCheck}
          sub={
            <Link
              href={khataHref(shopId)}
              className="font-semibold text-primary-dark hover:underline"
            >
              {plural(data.khata.customersWithDue, "customer")} with due · View
            </Link>
          }
        />
      </section>

      {/* items-start: the chart keeps its own height instead of stretching to the quick actions. */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3 lg:items-start">
        {newShop ? (
          <DashCard className="lg:col-span-2" delay={360}>
            <CardTitle title="Sales overview" hint="Last 30 days, completed bills" />
            <EmptyState
              className="mt-4"
              icon={ReceiptText}
              title="No sales yet"
              description="Your daily sales, best sellers and top customers appear here after the first bill."
              action={emptyAction}
            />
          </DashCard>
        ) : (
          <SalesTrendCard
            className="lg:col-span-2"
            delay={360}
            daily={data.daily}
            title="Sales overview"
            hint="Last 30 days, completed bills"
          />
        )}
        <QuickActions
          membership={membership}
          needStock={data.stock.lowStockCount + data.stock.outOfStockCount}
          delay={390}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
        <RecentBillsCard
          className="lg:col-span-2"
          delay={420}
          shopId={shopId}
          bills={data.recentBills}
          showCreator
          today={todayIsoDate()}
          emptyAction={emptyAction}
        />
        <LowStockCard shopId={shopId} stock={data.stock} items={data.lowStock} delay={450} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
        <TopProductsCard shopId={shopId} products={data.topProducts} delay={480} />
        <TopCustomersCard shopId={shopId} customers={data.topCustomers} delay={510} />
        {canViewOrders ? (
          <OrdersCard
            className="md:col-span-2 lg:col-span-1"
            shopId={shopId}
            orders={data.orders}
            recentOrders={data.recentOrders}
            delay={540}
          />
        ) : null}
      </div>
    </>
  );
}
