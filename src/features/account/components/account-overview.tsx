"use client";

import { useQuery } from "@tanstack/react-query";
import {
  BookOpenCheck,
  LayoutDashboard,
  Package,
  ReceiptText,
  Store,
  UserRound,
  Wallet,
} from "lucide-react";
import Link from "next/link";

import { CardTitle, DashCard, DashboardHero, KpiTile, ShortcutTile } from "@/components/dashboard";
import { EmptyState, LoadingState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { useMe, useMemberships } from "@/features/auth/hooks";
import { getHomePath } from "@/features/auth/routing";
import { shopsHref } from "@/features/marketplace/links";
import { MyOrderCard } from "@/features/orders/components/my-orders-list";
import { orderQueries } from "@/features/orders/queries";
import { isActiveOrder } from "@/features/orders/schemas";
import { firstName, formatToday } from "@/lib/format/date";
import { formatPaise } from "@/lib/format/money";

import { myBillsHref, myKhataHref, myOrdersHref, profileHref } from "../links";
import { accountQueries } from "../queries";
import { MyBillCard } from "./my-bills";

const RECENT = { shopId: "", page: 1, pageSize: 5 };
/** Enough recent orders to find the open ones; open orders are always the newest. */
const LATEST_ORDERS = { status: "all" as const, page: 1, pageSize: 20 };

/**
 * /account (CustomerDashboard): greeting, what's due across shops, open
 * orders, recent bills and quick links.
 */
export function AccountOverview() {
  const me = useMe();
  const memberships = useMemberships();
  const khata = useQuery(accountQueries.khata());
  const bills = useQuery(accountQueries.bills(RECENT));
  const orders = useQuery(orderQueries.myList(LATEST_ORDERS));

  if (!me.data) return <LoadingState label="Loading your account…" rows={6} />;
  const user = me.data;
  const home = getHomePath(user, memberships.data ?? null);
  const hasDashboard = home !== "/account";
  const activeOrders = (orders.data?.data ?? []).filter(isActiveOrder);
  const pending = khata.data?.totalPendingPaise ?? null;
  const owingShops = khata.data?.shops.filter((shop) => shop.balancePaise > 0).length ?? 0;

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHero
        eyebrow={formatToday()}
        title={`Namaste, ${firstName(user.name) || "there"}`}
        subtitle="Your orders, bills and khata from every shop on AVENZA."
        actions={
          <>
            <Button asChild variant="white">
              <Link href={shopsHref}>
                <Store aria-hidden="true" />
                Find shops
              </Link>
            </Button>
            {hasDashboard ? (
              <Button asChild variant="glass">
                <Link href={home}>
                  <LayoutDashboard aria-hidden="true" />
                  {home.startsWith("/platform-admin") ? "Admin dashboard" : "Business dashboard"}
                </Link>
              </Button>
            ) : null}
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <KpiTile
          tone="rose"
          label="Khata due"
          icon={Wallet}
          value={pending === null ? "…" : formatPaise(Math.max(0, pending))}
          sub={
            pending === null
              ? "Loading"
              : owingShops > 0
                ? `At ${owingShops} ${owingShops === 1 ? "shop" : "shops"}`
                : "Nothing due"
          }
        />
        <KpiTile
          tone="emerald"
          label="Open orders"
          icon={Package}
          value={orders.data ? String(activeOrders.length) : "…"}
          sub={orders.data ? "Placed, accepted or ready" : "Loading"}
        />
      </div>

      <section aria-label="Quick links" className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        <ShortcutTile
          title="Orders"
          meta="Track pickups"
          icon={Package}
          tone="emerald"
          href={myOrdersHref}
        />
        <ShortcutTile
          title="Bills"
          meta="From every shop"
          icon={ReceiptText}
          tone="violet"
          href={myBillsHref}
        />
        <ShortcutTile
          title="Khata"
          meta="Balance per shop"
          icon={BookOpenCheck}
          tone="amber"
          href={myKhataHref}
        />
        <ShortcutTile
          title="Profile"
          meta="Details and PIN code"
          icon={UserRound}
          tone="sky"
          href={profileHref}
        />
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-2">
        <DashCard aria-labelledby="active-orders-title">
          <CardTitle
            id="active-orders-title"
            title="Open orders"
            hint="Refreshes on its own while an order is open"
            link={{ href: myOrdersHref, label: "All orders" }}
          />
          <div className="mt-4">
            <QueryState
              query={orders}
              errorTitle="We couldn't load your orders"
              loading={<LoadingState label="Loading orders…" rows={2} />}
            >
              {() =>
                activeOrders.length === 0 ? (
                  <EmptyState
                    icon={Package}
                    title="No open orders"
                    description="Order from a shop near you and pick it up when it's ready."
                  />
                ) : (
                  <ul aria-label="Open orders" className="space-y-3">
                    {activeOrders.slice(0, 5).map((order) => (
                      <MyOrderCard key={order.id} order={order} />
                    ))}
                  </ul>
                )
              }
            </QueryState>
          </div>
        </DashCard>

        <DashCard aria-labelledby="recent-bills-title">
          <CardTitle
            id="recent-bills-title"
            title="Recent bills"
            link={{ href: myBillsHref, label: "All bills" }}
          />
          <div className="mt-4">
            <QueryState
              query={bills}
              errorTitle="We couldn't load your bills"
              loading={<LoadingState label="Loading bills…" rows={2} />}
            >
              {({ data }) =>
                data.length === 0 ? (
                  <EmptyState
                    icon={ReceiptText}
                    title="No bills yet"
                    description="Bills from shops that know your phone number or email show up here."
                  />
                ) : (
                  <ul aria-label="Recent bills" className="space-y-3">
                    {data.map((bill) => (
                      <MyBillCard key={bill.id} bill={bill} />
                    ))}
                  </ul>
                )
              }
            </QueryState>
          </div>
        </DashCard>
      </div>
    </div>
  );
}
