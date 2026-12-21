"use client";

import { useQuery } from "@tanstack/react-query";
import { History, X } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useState, type FormEvent } from "react";

import { ListMetaBar, Pagination } from "@/components/data/pagination";
import { filterSelectClass } from "@/components/data/search-bar";
import { inputClass } from "@/components/forms/text-field";
import { BackLink } from "@/components/layout/back-link";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState, LoadingState, PermissionDeniedState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { catalogAccess } from "@/features/catalog/access";
import { ProductSearchCombobox } from "@/features/catalog/components/product-search-combobox";
import { catalogQueries } from "@/features/catalog/queries";
import { useActiveMembership } from "@/hooks/use-active-membership";
import { useListParams } from "@/hooks/use-list-params";
import { cn } from "@/lib/utils";

import { inventoryQueries } from "../queries";
import { MOVEMENT_TYPE_LABELS, MOVEMENT_TYPES, type MovementType } from "../schemas";
import { MovementsTable } from "./movements-table";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * /business/[shopId]/inventory/movements: every stock change, newest first,
 * filtered by product, type and date range (inventory.view).
 */
export function MovementsList({ shopId }: { shopId: string }) {
  const { membership, memberships } = useActiveMembership();
  const access = catalogAccess(membership);
  const canView = access.canViewInventory;
  const { params, setParams } = useListParams(
    { productId: "", type: "all" as "all" | MovementType, from: "", to: "" },
    { type: ["all", ...MOVEMENT_TYPES] },
  );
  const query = {
    ...params,
    from: ISO_DATE.test(params.from) ? params.from : "",
    to: ISO_DATE.test(params.to) ? params.to : "",
  };
  const movements = useQuery({ ...inventoryQueries.movements(shopId, query), enabled: canView });
  const product = useQuery({
    ...catalogQueries.product(shopId, params.productId),
    enabled: canView && access.canViewCatalog && params.productId !== "",
  });

  if (memberships === undefined) return <LoadingState label="Loading shop…" rows={6} />;
  if (!membership || !canView) {
    return (
      <PermissionDeniedState
        title="You can't see this shop's stock history"
        action={
          <Button asChild variant="outline">
            <Link href={`/business/${shopId}` as Route}>Back to the dashboard</Link>
          </Button>
        }
      />
    );
  }

  const filtered =
    params.productId !== "" || params.type !== "all" || params.from !== "" || params.to !== "";

  return (
    <div className="space-y-5">
      <BackLink href={`/business/${shopId}/inventory` as Route}>Inventory</BackLink>
      <PageHeader
        icon={History}
        title="Stock movements"
        description="Every stock change: deliveries, sales, orders and adjustments."
      />

      <section aria-label="Filters" className="flex flex-col gap-4 card-surface p-3 sm:p-4">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          {params.productId ? (
            <div>
              <p className="mb-2 text-sm font-semibold text-foreground">Product</p>
              <div className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-slate-200 bg-surface-2/60 px-3">
                <span className="truncate text-sm font-semibold text-foreground">
                  {product.data?.name ?? (product.isPending ? "Loading…" : "Selected product")}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setParams({ productId: "" })}
                  aria-label="Show all products"
                >
                  <X aria-hidden="true" />
                  All products
                </Button>
              </div>
            </div>
          ) : access.canViewCatalog ? (
            <ProductSearchCombobox
              shopId={shopId}
              label="Product"
              placeholder="All products: search to pick one"
              onSelect={(picked) => setParams({ productId: picked.id })}
            />
          ) : null}
          <div>
            <label
              htmlFor="movement-type"
              className="mb-2 block text-sm font-semibold text-foreground"
            >
              Type
            </label>
            <select
              id="movement-type"
              value={params.type}
              onChange={(event) => setParams({ type: event.target.value as "all" | MovementType })}
              className={cn(filterSelectClass, "sm:w-full")}
            >
              <option value="all">All types</option>
              {MOVEMENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {MOVEMENT_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </div>
        </div>
        <DateRange
          key={`${params.from}|${params.to}`}
          from={params.from}
          to={params.to}
          onApply={(from, to) => setParams({ from, to })}
        />
      </section>

      <QueryState
        query={movements}
        errorTitle="We couldn't load stock movements"
        loading={<LoadingState label="Loading stock movements…" rows={6} />}
        isEmpty={(page) => page.data.length === 0}
        empty={
          <EmptyState
            icon={History}
            title={filtered ? "No movements match" : "No stock movements yet"}
            description={
              filtered
                ? "Try another product, type or date range."
                : "Opening stock, deliveries, sales and adjustments appear here."
            }
            action={
              filtered ? (
                <Button
                  variant="outline"
                  onClick={() => setParams({ productId: "", type: "all", from: "", to: "" })}
                >
                  Clear filters
                </Button>
              ) : null
            }
          />
        }
      >
        {(page) => (
          <div
            className="space-y-4 transition-opacity"
            style={{ opacity: movements.isPlaceholderData ? 0.6 : 1 }}
            aria-busy={movements.isPlaceholderData || undefined}
          >
            <ListMetaBar
              meta={page.meta}
              itemLabel="movements"
              onPageSizeChange={(pageSize) => setParams({ pageSize })}
            />
            <MovementsTable shopId={shopId} movements={page.data} />
            <Pagination
              label="Stock movement pages"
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

/** From / to dates, applied together so a half-typed range doesn't refetch. */
function DateRange({
  from,
  to,
  onApply,
}: {
  from: string;
  to: string;
  onApply: (from: string, to: string) => void;
}) {
  const [draft, setDraft] = useState({ from, to });
  const [error, setError] = useState<string | null>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (draft.from && draft.to && draft.from > draft.to) {
      setError("The start date must be on or before the end date.");
      return;
    }
    setError(null);
    onApply(draft.from, draft.to);
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      aria-label="Date range"
      className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end"
    >
      <div className="flex flex-1 flex-col gap-2">
        <label htmlFor="movement-from" className="text-sm font-semibold text-foreground">
          From
        </label>
        <input
          id="movement-from"
          type="date"
          value={draft.from}
          onChange={(event) => setDraft((current) => ({ ...current, from: event.target.value }))}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "movement-date-error" : undefined}
          className={cn(inputClass, "h-11")}
        />
      </div>
      <div className="flex flex-1 flex-col gap-2">
        <label htmlFor="movement-to" className="text-sm font-semibold text-foreground">
          To
        </label>
        <input
          id="movement-to"
          type="date"
          value={draft.to}
          onChange={(event) => setDraft((current) => ({ ...current, to: event.target.value }))}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "movement-date-error" : undefined}
          className={cn(inputClass, "h-11")}
        />
      </div>
      <div className="flex gap-2">
        <Button type="submit" className="h-11 flex-1 sm:flex-none">
          Apply dates
        </Button>
        {from || to ? (
          <Button type="button" variant="outline" className="h-11" onClick={() => onApply("", "")}>
            Clear dates
          </Button>
        ) : null}
      </div>
      {error ? (
        <p
          id="movement-date-error"
          role="alert"
          className="text-sm font-medium text-destructive sm:basis-full"
        >
          {error}
        </p>
      ) : null}
    </form>
  );
}
