"use client";

import { useQuery } from "@tanstack/react-query";
import { MapPin, Scale, Search, Store } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { ListMetaBar, Pagination } from "@/components/data/pagination";
import { SearchBar } from "@/components/data/search-bar";
import { EmptyState, LoadingState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { PinCodeForm } from "@/features/shops/components/pin-code-form";
import { usePinCode } from "@/features/shops/use-pin-code";
import { useListParams } from "@/hooks/use-list-params";

import { compareHref } from "../links";
import { marketplaceQueries } from "../queries";
import { ShopCard } from "./shop-card";

/**
 * /shops: shops on AVENZA around the customer's PIN code, a shop search,
 * the categories sold nearby and a way into price comparison. Public.
 */
export function ShopsBrowser() {
  const { pinCode, hydrated } = usePinCode();

  return (
    <div>
      <section className="hero-gradient">
        <div className="max-w-wrap container-px py-8 sm:py-12">
          <p className="text-sm font-semibold tracking-wider text-primary-dark uppercase">Shops</p>
          <h1 className="mt-1 text-h1">
            {pinCode ? `Shops near ${pinCode}` : "Find shops near you"}
          </h1>
          <p className="mt-3 max-w-2xl text-muted-foreground sm:text-lg">
            Browse local shops, compare prices and order for pickup or delivery. Pay the shop
            directly by UPI, bank transfer or cash.
          </p>
          <div className="mt-6 max-w-xl card-surface p-4 sm:p-5">
            <PinCodeForm size="compact" submitLabel="Show shops" />
          </div>
        </div>
      </section>

      <div className="max-w-wrap space-y-6 container-px py-6 sm:py-10">
        {!hydrated ? (
          <LoadingState label="Loading…" rows={4} />
        ) : pinCode ? (
          <ShopsForPinCode pinCode={pinCode} />
        ) : (
          <EmptyState
            icon={MapPin}
            title="Enter your PIN code"
            description="Shops on AVENZA around your PIN code appear here, with what they sell and whether they deliver."
          />
        )}
      </div>
    </div>
  );
}

function ShopsForPinCode({ pinCode }: { pinCode: string }) {
  const { params, setParams } = useListParams({ q: "" });
  const shops = useQuery(
    marketplaceQueries.shops({
      pinCode,
      q: params.q,
      page: params.page,
      pageSize: params.pageSize,
    }),
  );
  const categories = useQuery(marketplaceQueries.categories(pinCode));

  return (
    <>
      <CompareSearch />

      {categories.data && categories.data.length > 0 ? (
        <section aria-labelledby="nearby-categories-title">
          <h2 id="nearby-categories-title" className="text-base font-semibold">
            Sold near you
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {categories.data.slice(0, 16).map((category) => (
              <li key={category.name}>
                <Link
                  href={compareHref({ category: category.name })}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-sm font-medium text-foreground transition hover:border-primary hover:text-primary-dark"
                >
                  {category.name}
                  <span className="text-muted-foreground">
                    {category.shopCount} shop{category.shopCount === 1 ? "" : "s"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="shops-title" className="space-y-4">
        <h2 id="shops-title" className="text-h3">
          Shops in {pinCode}
        </h2>
        <SearchBar
          key={params.q}
          label="Search shops"
          placeholder="Shop name or type, e.g. pharmacy"
          defaultValue={params.q}
          onSearch={(q) => setParams({ q })}
        />
        <QueryState
          query={shops}
          errorTitle="We couldn't load shops"
          loading={<LoadingState label="Loading shops…" rows={4} />}
          isEmpty={(page) => page.data.length === 0}
          empty={
            params.q ? (
              <EmptyState
                icon={Search}
                title={`No shops match "${params.q}"`}
                description="Try another name or type of shop."
                action={
                  <Button variant="outline" onClick={() => setParams({ q: "" })}>
                    Show all shops
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={Store}
                title={`No shops on AVENZA in ${pinCode} yet`}
                description="Try a nearby PIN code. More shops join every week."
              />
            )
          }
        >
          {(page) => (
            <div
              className="space-y-4"
              style={{ opacity: shops.isPlaceholderData ? 0.6 : 1 }}
              aria-busy={shops.isPlaceholderData || undefined}
            >
              <ListMetaBar
                meta={page.meta}
                itemLabel="shops"
                onPageSizeChange={(pageSize) => setParams({ pageSize })}
              />
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Shops">
                {page.data.map((shop) => (
                  <ShopCard key={shop.id} shop={shop} />
                ))}
              </ul>
              <Pagination
                label="Shop pages"
                page={page.meta.page}
                totalPages={page.meta.totalPages}
                onPageChange={(next) => setParams({ page: next })}
              />
            </div>
          )}
        </QueryState>
      </section>
    </>
  );
}

/** "Compare prices" search: opens /compare with the query. */
function CompareSearch() {
  const router = useRouter();
  const [value, setValue] = useState("");
  return (
    <form
      role="search"
      aria-label="Compare prices"
      onSubmit={(event) => {
        event.preventDefault();
        const q = value.trim();
        if (q) router.push(compareHref({ q }));
      }}
      className="flex flex-col gap-3 rounded-2xl bg-linear-to-br from-primary-dark to-primary p-4 text-white shadow-hero sm:flex-row sm:items-end sm:p-5"
    >
      <div className="min-w-0 flex-1">
        <label htmlFor="compare-query" className="flex items-center gap-2 font-semibold">
          <Scale aria-hidden="true" className="size-5" />
          Compare prices near you
        </label>
        <input
          id="compare-query"
          type="search"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Product name or barcode"
          className="mt-2 h-12 w-full rounded-xl border border-white/40 bg-white px-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:ring-4 focus-visible:ring-white/40 focus-visible:outline-none"
        />
      </div>
      <Button type="submit" variant="white" size="xl">
        <Search aria-hidden="true" />
        Compare
      </Button>
    </form>
  );
}
