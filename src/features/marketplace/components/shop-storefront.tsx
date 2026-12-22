"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Package, Phone, Search, ShoppingBag } from "lucide-react";
import Link from "next/link";

import { Avatar } from "@/components/data/avatar";
import { ListMetaBar, Pagination } from "@/components/data/pagination";
import { filterSelectClass, SearchBar } from "@/components/data/search-bar";
import { EmptyState, LoadingState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { formatPhone } from "@/features/customers/schemas";
import { useListParams } from "@/hooks/use-list-params";
import { cn } from "@/lib/utils";
import { cartItemCount, useCart } from "@/stores/cart-store";

import { cartHref, shopsHref } from "../links";
import { marketplaceQueries } from "../queries";
import {
  PRODUCT_SORT_LABELS,
  PRODUCT_SORTS,
  shopPlace,
  type MarketShopDetail,
  type ProductSort,
} from "../schemas";
import { FulfilmentBadges, PlaceLine } from "./market-bits";
import { MarketProductCard } from "./market-product-card";

const STOCK_FILTERS = ["all", "in"] as const;
type StockFilter = (typeof STOCK_FILTERS)[number];

/** /shops/[slugOrId]: a shop's public storefront. */
export function ShopStorefront({ slugOrId }: { slugOrId: string }) {
  const shop = useQuery(marketplaceQueries.shop(slugOrId));
  return (
    <div className="max-w-wrap space-y-6 container-px py-6 sm:py-8">
      <Link
        href={shopsHref}
        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg text-sm font-semibold text-primary-dark hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        All shops
      </Link>
      <QueryState
        query={shop}
        errorTitle="We couldn't load this shop"
        loading={<LoadingState label="Loading shop…" rows={6} />}
      >
        {(data) => <Storefront shop={data} />}
      </QueryState>
    </div>
  );
}

function Storefront({ shop }: { shop: MarketShopDetail }) {
  const { params, setParams } = useListParams(
    { q: "", category: "", stock: "all" as StockFilter, sort: "name" as ProductSort },
    { stock: STOCK_FILTERS, sort: PRODUCT_SORTS },
  );
  const products = useQuery(
    marketplaceQueries.products(shop.id, {
      q: params.q,
      categoryId: params.category,
      inStock: params.stock === "in",
      sort: params.sort,
      page: params.page,
      pageSize: params.pageSize,
    }),
  );
  const cartShop = { id: shop.id, slug: shop.slug, name: shop.name };
  const cartHere = useCart((state) =>
    state.shop?.id === shop.id ? cartItemCount(state.lines) : 0,
  );
  const filtered = params.q !== "" || params.category !== "" || params.stock !== "all";
  const categoryName = shop.categories.find((category) => category.id === params.category)?.name;

  return (
    <>
      <section
        aria-labelledby="storefront-title"
        className="relative overflow-hidden rounded-3xl bg-linear-to-br from-primary-dark via-primary to-primary p-5 text-white shadow-hero sm:p-7"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 size-64 rounded-full bg-white/10 blur-2xl"
        />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <Avatar name={shop.name} brand size="xl" className="bg-white/20" />
            <div className="min-w-0">
              <h1 id="storefront-title" className="text-h2 break-words text-white">
                {shop.name}
              </h1>
              {shop.businessType ? <p className="text-white">{shop.businessType}</p> : null}
              <p className="mt-1 text-sm text-white">
                {shop.address.line1 ? `${shop.address.line1}, ` : ""}
                {shopPlace(shop.address)}
              </p>
              {shop.phone ? (
                <a
                  href={`tel:${shop.phone}`}
                  className="mt-2 inline-flex min-h-10 items-center gap-1.5 rounded-lg text-sm font-semibold text-white underline-offset-4 hover:underline"
                >
                  <Phone aria-hidden="true" className="size-4" />
                  {formatPhone(shop.phone)}
                </a>
              ) : null}
            </div>
          </div>
          <div className="flex flex-col items-start gap-3 sm:items-end">
            <div className="rounded-xl bg-white p-1.5">
              <FulfilmentBadges
                acceptsOrders={shop.acceptsOrders}
                offersDelivery={shop.offersDelivery}
              />
            </div>
            {cartHere > 0 ? (
              <Button asChild variant="white" size="lg">
                <Link href={cartHref}>
                  <ShoppingBag aria-hidden="true" />
                  View cart ({cartHere})
                </Link>
              </Button>
            ) : null}
          </div>
        </div>
      </section>

      {!shop.acceptsOrders ? (
        <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          {shop.name} isn&apos;t taking online orders right now. You can still browse prices and
          visit the shop.
        </p>
      ) : null}

      {shop.categories.length > 0 ? (
        <nav aria-label="Categories" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          <CategoryChip
            active={params.category === ""}
            onClick={() => setParams({ category: "" })}
            label="All"
            count={shop.productCount}
          />
          {shop.categories.map((category) => (
            <CategoryChip
              key={category.id}
              active={params.category === category.id}
              onClick={() => setParams({ category: category.id })}
              label={category.name}
              count={category.productCount}
            />
          ))}
        </nav>
      ) : null}

      <SearchBar
        key={params.q}
        label={`Search ${shop.name}`}
        placeholder="Search products"
        defaultValue={params.q}
        onSearch={(q) => setParams({ q })}
        filters={
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <label className="sr-only" htmlFor="storefront-stock">
              Stock
            </label>
            <select
              id="storefront-stock"
              value={params.stock}
              onChange={(event) => setParams({ stock: event.target.value as StockFilter })}
              className={filterSelectClass}
            >
              <option value="all">All items</option>
              <option value="in">In stock only</option>
            </select>
            <label className="sr-only" htmlFor="storefront-sort">
              Sort
            </label>
            <select
              id="storefront-sort"
              value={params.sort}
              onChange={(event) => setParams({ sort: event.target.value as ProductSort })}
              className={filterSelectClass}
            >
              {PRODUCT_SORTS.map((sort) => (
                <option key={sort} value={sort}>
                  {PRODUCT_SORT_LABELS[sort]}
                </option>
              ))}
            </select>
          </div>
        }
      />

      <QueryState
        query={products}
        errorTitle="We couldn't load products"
        loading={<LoadingState label="Loading products…" rows={6} />}
        isEmpty={(page) => page.data.length === 0}
        empty={
          <EmptyState
            icon={filtered ? Search : Package}
            title={
              filtered
                ? categoryName && !params.q
                  ? `Nothing in ${categoryName} right now`
                  : "No products match"
                : `${shop.name} hasn't listed products yet`
            }
            description={
              filtered
                ? "Try another search or category, or show items out of stock too."
                : undefined
            }
            action={
              filtered ? (
                <Button
                  variant="outline"
                  onClick={() => setParams({ q: "", category: "", stock: "all" })}
                >
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        }
      >
        {(page) => (
          <div
            className="space-y-4"
            style={{ opacity: products.isPlaceholderData ? 0.6 : 1 }}
            aria-busy={products.isPlaceholderData || undefined}
          >
            <ListMetaBar
              meta={page.meta}
              itemLabel="products"
              onPageSizeChange={(pageSize) => setParams({ pageSize })}
            />
            <ul
              className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
              aria-label="Products"
            >
              {page.data.map((product) => (
                <MarketProductCard
                  key={product.id}
                  product={product}
                  shop={cartShop}
                  canOrder={shop.acceptsOrders}
                />
              ))}
            </ul>
            <Pagination
              label="Product pages"
              page={page.meta.page}
              totalPages={page.meta.totalPages}
              onPageChange={(next) => setParams({ page: next })}
            />
          </div>
        )}
      </QueryState>

      <PlaceLine>
        Prices and stock are the shop&apos;s own and can change before you order.
      </PlaceLine>
    </>
  );
}

function CategoryChip({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold whitespace-nowrap transition",
        active
          ? "border-transparent bg-linear-to-br from-primary to-primary-dark text-white shadow-brand"
          : "border-slate-200 bg-white text-foreground hover:border-primary hover:text-primary-dark",
      )}
    >
      {label}
      <span className={active ? "text-white" : "text-muted-foreground"}>{count}</span>
    </button>
  );
}
