"use client";

import { useQuery } from "@tanstack/react-query";
import {
  BadgeCheck,
  CalendarClock,
  CalendarX2,
  ChevronRight,
  History,
  PauseCircle,
  Settings,
  Store,
  UserPlus,
  Users,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { CardTitle, DashCard, DashboardHero, KpiTile, ShortcutTile } from "@/components/dashboard";
import { Avatar } from "@/components/data/avatar";
import { EmptyState, QueryState } from "@/components/states";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useMe } from "@/features/auth/hooks";
import { ShopLifecycleBadge } from "@/features/shops/components/shop-lifecycle-badge";
import { getShopLifecycle } from "@/features/shops/status";
import { firstName, formatShortDate, formatToday, greeting, todayIsoDate } from "@/lib/format/date";

import { adminQueries } from "../queries";
import type { AdminDashboard as DashboardData } from "../schemas";
import { ActivityList } from "./activity-list";

const count = (value: number) => value.toLocaleString("en-IN");

/** /platform-admin: platform numbers, recent shops and activity (jai-mata-di AdminDashboard look). */
export function AdminDashboard() {
  const me = useMe();
  const dashboard = useQuery(adminQueries.dashboard());
  const name = firstName(me.data?.name ?? "");

  return (
    <div className="space-y-4 sm:space-y-6">
      <DashboardHero
        eyebrow={`${greeting()}${name ? `, ${name}` : ""} 👋`}
        title="Platform dashboard"
        subtitle={formatToday()}
        actions={
          <>
            <Button asChild variant="white">
              <Link href="/platform-admin/shops/new">
                <UserPlus aria-hidden="true" />
                Onboard shop
              </Link>
            </Button>
            <Button asChild variant="glass">
              <Link href="/platform-admin/shops">
                <Store aria-hidden="true" />
                All shops
              </Link>
            </Button>
          </>
        }
      />

      <QueryState
        query={dashboard}
        errorTitle="We couldn't load the dashboard"
        loading={<DashboardSkeleton />}
      >
        {(data) => <DashboardBody data={data} />}
      </QueryState>
    </div>
  );
}

function DashboardBody({ data }: { data: DashboardData }) {
  const { shops, customers } = data;
  const today = todayIsoDate();
  return (
    <>
      <section
        aria-label="Platform summary"
        className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-6"
      >
        <KpiTile
          delay={60}
          tone="sky"
          label="Total shops"
          value={count(shops.total)}
          icon={Store}
        />
        <KpiTile
          delay={100}
          tone="emerald"
          label="Active shops"
          value={count(shops.active)}
          icon={BadgeCheck}
        />
        <KpiTile
          delay={140}
          tone="amber"
          label="Expired shops"
          value={count(shops.expired)}
          icon={CalendarX2}
          sub={shops.expired > 0 ? "Validity ended" : "None"}
        />
        <KpiTile
          delay={180}
          tone="rose"
          label="Suspended"
          value={count(shops.suspended)}
          icon={PauseCircle}
        />
        <KpiTile
          delay={220}
          tone="orange"
          label="Expiring soon"
          value={count(shops.expiringSoon)}
          icon={CalendarClock}
          sub="Within 30 days"
        />
        <KpiTile
          delay={260}
          tone="violet"
          label="Customers"
          value={count(customers.total)}
          icon={Users}
          sub={`${count(customers.newThisMonth)} new this month`}
        />
      </section>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
        <DashCard className="lg:col-span-2" flush delay={300} aria-labelledby="recent-shops-title">
          <div className="px-4 pt-4 sm:px-6 sm:pt-6">
            <CardTitle
              id="recent-shops-title"
              title="Recent shops"
              hint="The latest onboarded shops"
              link={{ href: "/platform-admin/shops", label: "View all" }}
            />
          </div>
          {data.recentShops.length === 0 ? (
            <div className="px-4 pt-3 sm:px-6">
              <EmptyState
                compact
                icon={Store}
                title="No shops yet"
                description="Onboard the first shop to get started."
                action={
                  <Button asChild size="sm">
                    <Link href="/platform-admin/shops/new">Onboard shop</Link>
                  </Button>
                }
              />
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {data.recentShops.map((shop) => (
                <li key={shop.id}>
                  <Link
                    href={`/platform-admin/shops/${shop.id}` as Route}
                    className="group flex items-center gap-3 px-4 py-3 transition hover:bg-slate-50 sm:px-6"
                  >
                    <Avatar name={shop.name} brand />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">{shop.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {shop.ownerName} · {shop.address.city}, {shop.address.pinCode}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <ShopLifecycleBadge lifecycle={getShopLifecycle(shop, today)} />
                      <span className="hidden text-[11px] text-muted-foreground sm:block">
                        Added {formatShortDate(shop.createdAt)}
                      </span>
                    </div>
                    <ChevronRight
                      aria-hidden="true"
                      className="hidden size-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-primary sm:block"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </DashCard>

        <DashCard delay={340} aria-labelledby="quick-actions-title">
          <CardTitle id="quick-actions-title" title="Quick actions" hint="Platform management" />
          <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-2">
            <ShortcutTile
              primary
              href="/platform-admin/shops/new"
              title="Onboard"
              meta="Add a shop"
              icon={UserPlus}
            />
            <ShortcutTile
              href="/platform-admin/shops"
              title="Shops"
              meta={`${count(shops.total)} total`}
              icon={Store}
              tone="sky"
            />
            <ShortcutTile
              href={"/platform-admin/shops?status=expired" as Route}
              title="Expired"
              meta={shops.expired > 0 ? `${count(shops.expired)} to renew` : "None"}
              warn={shops.expired > 0}
              icon={CalendarX2}
              tone="amber"
            />
            <ShortcutTile
              href="/platform-admin/customers"
              title="Customers"
              meta={`${count(customers.total)} registered`}
              icon={Users}
              tone="violet"
            />
            <ShortcutTile
              href="/platform-admin/audit-log"
              title="Activity"
              meta="Audit log"
              icon={History}
              tone="indigo"
            />
            <ShortcutTile
              href="/platform-admin/settings"
              title="Settings"
              meta="Platform"
              icon={Settings}
              tone="slate"
            />
          </div>
        </DashCard>
      </div>

      <DashCard flush delay={380} aria-labelledby="recent-activity-title">
        <div className="px-4 pt-4 sm:px-6 sm:pt-6">
          <CardTitle
            id="recent-activity-title"
            title="Recent activity"
            hint="Every admin change is recorded"
            link={{ href: "/platform-admin/audit-log", label: "Audit log" }}
          />
        </div>
        {data.recentActivity.length === 0 ? (
          <div className="px-4 pt-3 sm:px-6">
            <EmptyState compact icon={History} title="No activity yet" />
          </div>
        ) : (
          <div className="mt-2">
            <ActivityList entries={data.recentActivity} />
          </div>
        )}
      </DashCard>
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-4 sm:space-y-6">
      <span className="sr-only">Loading the dashboard…</span>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} aria-hidden="true" className="h-28 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
        <Skeleton aria-hidden="true" className="h-72 rounded-2xl lg:col-span-2" />
        <Skeleton aria-hidden="true" className="h-72 rounded-2xl" />
      </div>
    </div>
  );
}
