"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowRight, MapPin, Scale, Search } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { Avatar } from "@/components/data/avatar";
import { ListMetaBar, Pagination } from "@/components/data/pagination";
import { filterSelectClass, SearchBar } from "@/components/data/search-bar";
import { EmptyState, LoadingState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { PinCodeForm } from "@/features/shops/components/pin-code-form";
import { usePinCode } from "@/features/shops/use-pin-code";
import { useListParams } from "@/hooks/use-list-params";
import { formatPaise } from "@/lib/format/money";

import { marketplaceQueries } from "../queries";
import { sizeLabel, stockLevel, type ComparedProduct } from "../schemas";
import { StockBadge } from "./market-bits";

/**
 * /compare: one product across the shops in the customer's PIN code
 * (GET /marketplace/products/search), lowest to highest price, each offer
 * linking to its shop. Public.
 */
export function PriceCompare() {
  const { pinCode, hydrated } = usePinCode();
  return (
    <div className="max-w-wrap space-y-6 container-px py-6 sm:py-10">
      <div className="flex items-start gap-3">
        <span className="hidden size-12 shrink-0 items-center justify-center rounded-2xl bg-card text-primary-dark shadow-sm ring-1 ring-slate-200/80 sm:flex">
          <Scale aria-hidden="true" className="size-6" />
        </span>
        <div>
          <h1 className="text-[clamp(1.375rem,1vw+1.1rem,1.75rem)] leading-tight">
            Compare prices{pinCode ? ` near ${pinCode}` : ""}
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            The same product at every AVENZA shop around you, cheapest first.
          </p>
        </div>
      </div>
      {!hydrated ? (
        <LoadingState rows={3} />
      ) : pinCode ? (
        <CompareResults pinCode={pinCode} />
      ) : (
        <div className="max-w-xl card-surface p-4 sm:p-5">
          <p className="mb-3 text-sm text-muted-foreground">
            Enter your PIN code to compare prices at shops near you.
          </p>
          <PinCodeForm size="compact" submitLabel="Compare here" />
        </div>
      )}
    </div>
  );
}

function CompareResults({ pinCode }: { pinCode: string }) {
  const { params, setParams } = useListParams({ q: "", category: "" });
  const categories = useQuery(marketplaceQueries.categories(pinCode));
  const searching = params.q !== "" || params.category !== "";
  const results = useQuery({
    ...marketplaceQueries.search({
      pinCode,
      q: params.q,
      categoryName: params.category,
      page: params.page,
      pageSize: params.pageSize,
    }),
    enabled: searching,
  });

  return (
    <>
      <SearchBar
        key={params.q}
        label="Search a product to compare"
        placeholder="Product name or barcode, e.g. atta 5 kg"
        defaultValue={params.q}
        onSearch={(q) => setParams({ q })}
        filters={
          categories.data && categories.data.length > 0 ? (
            <>
              <label className="sr-only" htmlFor="compare-category">
                Category
              </label>
              <select
                id="compare-category"
                value={params.category}
                onChange={(event) => setParams({ category: event.target.value })}
                className={filterSelectClass}
              >
                <option value="">All categories</option>
                {categories.data.map((category) => (
                  <option key={category.name} value={category.name}>
                    {category.name}
                  </option>
                ))}
              </select>
            </>
          ) : undefined
        }
      />

      {!searching ? (
        <EmptyState
          icon={Search}
          title="What are you looking for?"
          description="Search a product by name or barcode, or pick a category, to see its price at each shop."
        />
      ) : (
        <QueryState
          query={results}
          errorTitle="We couldn't compare prices"
          loading={<LoadingState label="Comparing prices…" rows={4} />}
          isEmpty={(page) => page.data.length === 0}
          empty={
            <EmptyState
              icon={Search}
              title={
                params.q
                  ? `No shops near ${pinCode} list "${params.q}"`
                  : `Nothing in ${params.category} near ${pinCode} yet`
              }
              description="Try another spelling or a shorter search."
              action={
                <Button variant="outline" onClick={() => setParams({ q: "", category: "" })}>
                  Clear search
                </Button>
              }
            />
          }
        >
          {(page) => (
            <div
              className="space-y-4"
              style={{ opacity: results.isPlaceholderData ? 0.6 : 1 }}
              aria-busy={results.isPlaceholderData || undefined}
            >
              <ListMetaBar
                meta={page.meta}
                itemLabel="products"
                onPageSizeChange={(pageSize) => setParams({ pageSize })}
              />
              <ul className="grid gap-4 lg:grid-cols-2" aria-label="Price comparison">
                {page.data.map((product) => (
                  <ComparedProductCard key={product.key} product={product} />
                ))}
              </ul>
              <Pagination
                label="Result pages"
                page={page.meta.page}
                totalPages={page.meta.totalPages}
                onPageChange={(next) => setParams({ page: next })}
              />
            </div>
          )}
        </QueryState>
      )}
    </>
  );
}

export function ComparedProductCard({ product }: { product: ComparedProduct }) {
  const range =
    product.minPricePaise === product.maxPricePaise
      ? formatPaise(product.minPricePaise)
      : `${formatPaise(product.minPricePaise)} – ${formatPaise(product.maxPricePaise)}`;
  const shops = product.offers.length;
  return (
    <li className="card-surface p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <Avatar name={product.name} shape="square" size="lg" />
        <div className="min-w-0 flex-1">
          <h2 className="text-base leading-snug font-semibold break-words">{product.name}</h2>
          <p className="text-sm text-muted-foreground">
            {[product.brand, sizeLabel(product)].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-bold text-primary-dark tabular-nums">{range}</p>
          <p className="text-xs text-muted-foreground">
            at {shops} shop{shops === 1 ? "" : "s"}
          </p>
        </div>
      </div>
      <ol className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-100">
        {product.offers.map((offer, index) => (
          <li key={`${offer.shopId}-${offer.productId}`} className="flex items-center gap-3 p-3">
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 font-semibold break-words">
                {offer.shopName}
                {index === 0 && shops > 1 ? (
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200 ring-inset">
                    Lowest price
                  </span>
                ) : null}
              </p>
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin aria-hidden="true" className="size-3.5" />
                {offer.city}
              </p>
              <div className="mt-1.5">
                <StockBadge level={stockLevel({ inStock: offer.inStock, lowStock: false })} />
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <p className="font-bold tabular-nums">
                {formatPaise(offer.sellingPricePaise)}
                {offer.mrpPaise !== null && offer.mrpPaise > offer.sellingPricePaise ? (
                  <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                    <span className="sr-only">MRP </span>
                    <s>{formatPaise(offer.mrpPaise)}</s>
                  </span>
                ) : null}
              </p>
              <Link
                href={
                  `/shops/${encodeURIComponent(offer.shopId)}?q=${encodeURIComponent(product.name)}` as Route
                }
                className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-primary-dark hover:bg-accent"
              >
                View at shop
                <ArrowRight aria-hidden="true" className="size-4" />
                <span className="sr-only"> {offer.shopName}</span>
              </Link>
            </div>
          </li>
        ))}
      </ol>
    </li>
  );
}
