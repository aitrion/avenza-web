"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Mail, Phone, Store, UserPlus } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { FilterTabs } from "@/components/data/filter-tabs";
import {
  CardDetail,
  cardActionClass,
  DesktopTable,
  MobileCard,
  MobileList,
} from "@/components/data/mobile-list";
import { ListMetaBar, Pagination } from "@/components/data/pagination";
import { SearchBar } from "@/components/data/search-bar";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState, LoadingState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { InvitationStatusBadge } from "@/features/shops/components/invitation-status-badge";
import { ShopLifecycleBadge } from "@/features/shops/components/shop-lifecycle-badge";
import type { ShopSummary } from "@/features/shops/schemas";
import { getShopLifecycle } from "@/features/shops/status";
import { useListParams } from "@/hooks/use-list-params";
import { formatIsoDate, todayIsoDate } from "@/lib/format/date";

import { adminQueries } from "../queries";
import { SHOP_SORTS, SHOP_STATUS_FILTERS, type ShopSort, type ShopStatusFilter } from "../schemas";

const STATUS_TABS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "expired", label: "Expired" },
  { value: "suspended", label: "Suspended" },
] as const satisfies readonly { value: ShopStatusFilter; label: string }[];

const SORT_LABELS: Record<ShopSort, string> = {
  "-createdAt": "Newest first",
  name: "Name (A–Z)",
  validTo: "Validity ending first",
};

/** /platform-admin/shops: searchable, filterable, paginated shop directory. */
export function ShopsList() {
  const { params, setParams } = useListParams(
    { q: "", status: "all" as ShopStatusFilter, sort: "-createdAt" as ShopSort },
    { status: SHOP_STATUS_FILTERS, sort: SHOP_SORTS },
  );
  const shops = useQuery(adminQueries.shopList(params));
  const today = todayIsoDate();
  const filtered = params.q !== "" || params.status !== "all";

  return (
    <div className="space-y-5">
      <PageHeader
        icon={Store}
        title="Shops"
        description="Every shop on AVENZA: status, validity and owner invitation."
        actions={
          <Button asChild>
            <Link href="/platform-admin/shops/new">
              <UserPlus aria-hidden="true" />
              Onboard shop
            </Link>
          </Button>
        }
      />

      <SearchBar
        key={params.q}
        label="Search shops"
        placeholder="Shop, owner, phone, email, PIN code or district"
        defaultValue={params.q}
        onSearch={(q) => setParams({ q })}
        filters={
          <div className="flex items-center gap-2">
            <label htmlFor="shop-sort" className="sr-only">
              Sort shops
            </label>
            <select
              id="shop-sort"
              value={params.sort}
              onChange={(event) => setParams({ sort: event.target.value as ShopSort })}
              className="h-11 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 focus-visible:outline-none sm:w-auto"
            >
              {SHOP_SORTS.map((sort) => (
                <option key={sort} value={sort}>
                  {SORT_LABELS[sort]}
                </option>
              ))}
            </select>
          </div>
        }
      />

      <FilterTabs
        label="Filter shops by status"
        tabs={STATUS_TABS}
        value={params.status}
        onChange={(status) => setParams({ status })}
      />

      <QueryState
        query={shops}
        errorTitle="We couldn't load shops"
        loading={<LoadingState label="Loading shops…" rows={6} />}
        isEmpty={(page) => page.data.length === 0}
        empty={
          <EmptyState
            icon={Store}
            title={filtered ? "No shops match" : "No shops yet"}
            description={
              filtered
                ? "Try another search or status."
                : "Onboard the first shop to send its owner an invitation."
            }
            action={
              filtered ? (
                <Button variant="outline" onClick={() => setParams({ q: "", status: "all" })}>
                  Clear filters
                </Button>
              ) : (
                <Button asChild>
                  <Link href="/platform-admin/shops/new">Onboard shop</Link>
                </Button>
              )
            }
          />
        }
      >
        {(page) => (
          <div
            className="space-y-4 transition-opacity"
            style={{ opacity: shops.isPlaceholderData ? 0.6 : 1 }}
            aria-busy={shops.isPlaceholderData || undefined}
          >
            <ListMetaBar
              meta={page.meta}
              itemLabel="shops"
              onPageSizeChange={(pageSize) => setParams({ pageSize })}
            />
            <MobileList label="Shops">
              {page.data.map((shop) => (
                <ShopCard key={shop.id} shop={shop} today={today} />
              ))}
            </MobileList>
            <DesktopTable>
              <table>
                <caption className="sr-only">Shops</caption>
                <thead>
                  <tr>
                    <th scope="col">Shop</th>
                    <th scope="col">Owner</th>
                    <th scope="col">Location</th>
                    <th scope="col">Validity</th>
                    <th scope="col">Status</th>
                    <th scope="col">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {page.data.map((shop) => (
                    <ShopRow key={shop.id} shop={shop} today={today} />
                  ))}
                </tbody>
              </table>
            </DesktopTable>
            <Pagination
              label="Shops pages"
              page={page.meta.page}
              totalPages={page.meta.totalPages}
              onPageChange={(next) => setParams({ page: next })}
            />
          </div>
        )}
      </QueryState>
    </div>
  );
}

function shopHref(shop: ShopSummary): Route {
  return `/platform-admin/shops/${shop.id}` as Route;
}

function ShopRow({ shop, today }: { shop: ShopSummary; today: string }) {
  return (
    <tr>
      <td>
        <Link
          href={shopHref(shop)}
          className="font-semibold text-foreground hover:text-primary-dark"
        >
          {shop.name}
        </Link>
        {shop.contact.phone ? (
          <p className="text-xs text-muted-foreground">{shop.contact.phone}</p>
        ) : null}
      </td>
      <td>
        <p className="font-medium text-foreground">{shop.owner.name || shop.ownerName}</p>
        <p className="text-xs break-all text-muted-foreground">{shop.owner.email}</p>
        {shop.owner.invitationStatus !== "accepted" ? (
          <div className="mt-1">
            <InvitationStatusBadge status={shop.owner.invitationStatus} />
          </div>
        ) : null}
      </td>
      <td>
        <p className="text-foreground">
          {shop.address.city}, {shop.address.district}
        </p>
        <p className="text-xs text-muted-foreground">
          {shop.address.state} · {shop.address.pinCode}
        </p>
      </td>
      <td className="whitespace-nowrap">
        <p className="text-foreground">{formatIsoDate(shop.validTo)}</p>
        <p className="text-xs text-muted-foreground">from {formatIsoDate(shop.validFrom)}</p>
      </td>
      <td>
        <ShopLifecycleBadge lifecycle={getShopLifecycle(shop, today)} />
      </td>
      <td className="text-right">
        <Link
          href={shopHref(shop)}
          className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-primary-dark hover:bg-accent"
        >
          Manage
          <ChevronRight aria-hidden="true" className="size-4" />
          <span className="sr-only">{shop.name}</span>
        </Link>
      </td>
    </tr>
  );
}

function ShopCard({ shop, today }: { shop: ShopSummary; today: string }) {
  return (
    <MobileCard
      title={shop.name}
      subtitle={`${shop.address.city}, ${shop.address.district} · ${shop.address.pinCode}`}
      badge={<ShopLifecycleBadge lifecycle={getShopLifecycle(shop, today)} />}
      actions={
        <>
          <Link href={shopHref(shop)} className={cardActionClass}>
            Manage
            <span className="sr-only">{shop.name}</span>
          </Link>
          {shop.contact.phone ? (
            <a href={`tel:${shop.contact.phone}`} className={cardActionClass}>
              <Phone aria-hidden="true" className="size-4" />
              Call
            </a>
          ) : null}
          <a href={`mailto:${shop.owner.email}`} className={cardActionClass}>
            <Mail aria-hidden="true" className="size-4" />
            Email owner
          </a>
        </>
      }
    >
      <CardDetail label="Owner">{shop.owner.name || shop.ownerName}</CardDetail>
      <CardDetail label="Valid until">{formatIsoDate(shop.validTo)}</CardDetail>
      <CardDetail label="Owner email" wide>
        {shop.owner.email}
      </CardDetail>
      {shop.owner.invitationStatus !== "accepted" ? (
        <CardDetail label="Invitation" wide>
          <InvitationStatusBadge status={shop.owner.invitationStatus} />
        </CardDetail>
      ) : null}
    </MobileCard>
  );
}
