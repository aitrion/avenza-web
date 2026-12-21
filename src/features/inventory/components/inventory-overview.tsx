"use client";

import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import {
  Boxes,
  History,
  IndianRupee,
  Package,
  PackageCheck,
  PackagePlus,
  PackageX,
  SlidersHorizontal,
  TriangleAlert,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { CardTitle, DashCard, KpiTile } from "@/components/dashboard";
import { FilterTabs } from "@/components/data/filter-tabs";
import {
  CardDetail,
  cardActionClass,
  DesktopTable,
  MobileCard,
  MobileList,
} from "@/components/data/mobile-list";
import { ListMetaBar, Pagination } from "@/components/data/pagination";
import { filterSelectClass, SearchBar } from "@/components/data/search-bar";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState, LoadingState, PermissionDeniedState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { catalogAccess, type CatalogAccess } from "@/features/catalog/access";
import { productHref } from "@/features/catalog/components/catalog-tabs";
import { brandAndPack, ProductThumb, StockBadge } from "@/features/catalog/components/product-bits";
import { catalogQueries } from "@/features/catalog/queries";
import type { Product, ProductStockFilter } from "@/features/catalog/schemas";
import { useActiveMembership } from "@/hooks/use-active-membership";
import { useListParams } from "@/hooks/use-list-params";
import { formatPaise } from "@/lib/format/money";

import { inventoryQueries } from "../queries";
import type { InventorySummary } from "../schemas";
import { useStockDialogs } from "./stock-dialogs";

const STOCK_TABS = [
  { value: "all", label: "All" },
  { value: "low", label: "Low stock" },
  { value: "out", label: "Out of stock" },
  { value: "in", label: "In stock" },
] as const satisfies readonly { value: ProductStockFilter; label: string }[];

const INVENTORY_SORTS = ["stock", "name", "-updatedAt"] as const;
type InventorySort = (typeof INVENTORY_SORTS)[number];
const SORT_LABELS: Record<InventorySort, string> = {
  stock: "Stock (lowest first)",
  name: "Name (A–Z)",
  "-updatedAt": "Recently updated",
};

const LOW_STOCK_LIMIT = 6;

/**
 * /business/[shopId]/inventory (jai-mata-di admin inventory look): summary
 * tiles, low-stock alerts and the stock table. inventory.view sees it all;
 * Stock in needs inventory.stock_in and Adjust inventory.adjust.
 */
export function InventoryOverview({ shopId }: { shopId: string }) {
  const { membership, memberships } = useActiveMembership();
  const access = catalogAccess(membership);
  const canView = access.canViewInventory;
  const summary = useQuery({ ...inventoryQueries.summary(shopId), enabled: canView });
  const lowStock = useQuery({
    ...inventoryQueries.lowStock(shopId, LOW_STOCK_LIMIT),
    enabled: canView,
  });
  const { params, setParams } = useListParams(
    { q: "", stock: "all" as ProductStockFilter, sort: "stock" as InventorySort },
    { stock: ["all", "in", "low", "out"], sort: INVENTORY_SORTS },
  );
  const products = useQuery({
    ...catalogQueries.products(shopId, { ...params, categoryId: "", status: "active" }),
    enabled: canView,
  });
  const dialogs = useStockDialogs(shopId, access.canViewCost);

  if (memberships === undefined) return <LoadingState label="Loading shop…" rows={6} />;
  if (!membership || !canView) {
    return (
      <PermissionDeniedState
        title="You can't see this shop's stock"
        action={
          <Button asChild variant="outline">
            <Link href={`/business/${shopId}` as Route}>Back to the dashboard</Link>
          </Button>
        }
      />
    );
  }

  const filtered = params.q !== "" || params.stock !== "all";

  return (
    <div className="space-y-5">
      <PageHeader
        icon={Boxes}
        title="Inventory"
        description="Stock on hand, low-stock alerts and every stock change."
        actions={
          <Button asChild variant="outline">
            <Link href={`/business/${shopId}/inventory/movements` as Route}>
              <History aria-hidden="true" />
              Stock movements
            </Link>
          </Button>
        }
      />

      <SummaryTiles summary={summary.data} />

      <LowStockCard
        shopId={shopId}
        query={lowStock}
        access={access}
        onStockIn={dialogs.openStockIn}
        onShowAll={() => setParams({ stock: "low", q: "" })}
      />

      <section aria-labelledby="stock-table-title" className="space-y-4">
        <h2 id="stock-table-title" className="text-lg font-semibold text-foreground">
          Stock by product
        </h2>
        <SearchBar
          key={params.q}
          label="Search stock"
          placeholder="Name, brand, SKU or barcode"
          defaultValue={params.q}
          onSearch={(q) => setParams({ q })}
          filters={
            <div>
              <label htmlFor="inventory-sort" className="sr-only">
                Sort stock
              </label>
              <select
                id="inventory-sort"
                value={params.sort}
                onChange={(event) => setParams({ sort: event.target.value as InventorySort })}
                className={filterSelectClass}
              >
                {INVENTORY_SORTS.map((sort) => (
                  <option key={sort} value={sort}>
                    {SORT_LABELS[sort]}
                  </option>
                ))}
              </select>
            </div>
          }
        />
        <FilterTabs
          label="Filter by stock level"
          tabs={STOCK_TABS}
          value={params.stock}
          onChange={(stock) => setParams({ stock })}
        />
        <QueryState
          query={products}
          errorTitle="We couldn't load stock"
          loading={<LoadingState label="Loading stock…" rows={6} />}
          isEmpty={(page) => page.data.length === 0}
          empty={
            <EmptyState
              icon={Package}
              title={
                params.stock === "low" && !params.q
                  ? "Nothing is low on stock"
                  : params.stock === "out" && !params.q
                    ? "Nothing is out of stock"
                    : filtered
                      ? "No products match"
                      : "No active products yet"
              }
              description={filtered ? undefined : "Add products to start tracking stock."}
              action={
                filtered ? (
                  <Button variant="outline" onClick={() => setParams({ q: "", stock: "all" })}>
                    Show all stock
                  </Button>
                ) : null
              }
            />
          }
        >
          {(page) => (
            <div
              className="space-y-4 transition-opacity"
              style={{ opacity: products.isPlaceholderData ? 0.6 : 1 }}
              aria-busy={products.isPlaceholderData || undefined}
            >
              <ListMetaBar
                meta={page.meta}
                itemLabel="products"
                onPageSizeChange={(pageSize) => setParams({ pageSize })}
              />
              <MobileList label="Stock">
                {page.data.map((product) => (
                  <StockCard
                    key={product.id}
                    shopId={shopId}
                    product={product}
                    access={access}
                    onStockIn={dialogs.openStockIn}
                    onAdjust={dialogs.openAdjust}
                  />
                ))}
              </MobileList>
              <DesktopTable>
                <table>
                  <caption className="sr-only">Stock</caption>
                  <thead>
                    <tr>
                      <th scope="col">Product</th>
                      <th scope="col">SKU</th>
                      {access.canViewCost ? <th scope="col">Purchase price</th> : null}
                      <th scope="col">Selling price</th>
                      <th scope="col" className="text-right!">
                        Available
                      </th>
                      <th scope="col" className="text-right!">
                        Alert at
                      </th>
                      <th scope="col">Status</th>
                      {access.canStockIn || access.canAdjust ? (
                        <th scope="col">
                          <span className="sr-only">Actions</span>
                        </th>
                      ) : null}
                    </tr>
                  </thead>
                  <tbody>
                    {page.data.map((product) => (
                      <StockRow
                        key={product.id}
                        shopId={shopId}
                        product={product}
                        access={access}
                        onStockIn={dialogs.openStockIn}
                        onAdjust={dialogs.openAdjust}
                      />
                    ))}
                  </tbody>
                </table>
              </DesktopTable>
              <Pagination
                label="Stock pages"
                page={page.meta.page}
                totalPages={page.meta.totalPages}
                onPageChange={(next) => setParams({ page: next })}
              />
            </div>
          )}
        </QueryState>
      </section>

      {dialogs.dialogs}
    </div>
  );
}

function SummaryTiles({ summary }: { summary: InventorySummary | undefined }) {
  const value = (n: number | undefined) => (n === undefined ? "—" : n.toLocaleString("en-IN"));
  const showValue = summary?.stockValuePaise !== null && summary?.stockValuePaise !== undefined;
  return (
    <section
      aria-label="Stock summary"
      className={`grid grid-cols-2 gap-3 sm:gap-4 ${showValue ? "md:grid-cols-5" : "md:grid-cols-4"}`}
    >
      <KpiTile
        delay={40}
        tone="sky"
        label="Products"
        value={value(summary?.products)}
        icon={Package}
        sub={summary ? `${summary.activeProducts.toLocaleString("en-IN")} active` : undefined}
      />
      <KpiTile
        delay={80}
        tone="emerald"
        label="Total units"
        value={value(summary?.totalUnits)}
        icon={PackageCheck}
      />
      <KpiTile
        delay={120}
        tone="amber"
        label="Low stock"
        value={value(summary?.lowStockCount)}
        icon={TriangleAlert}
        sub="At or below their alert level"
      />
      <KpiTile
        delay={160}
        tone="rose"
        label="Out of stock"
        value={value(summary?.outOfStockCount)}
        icon={PackageX}
      />
      {showValue && summary?.stockValuePaise != null ? (
        <KpiTile
          delay={200}
          tone="violet"
          label="Stock value"
          value={formatPaise(summary.stockValuePaise)}
          icon={IndianRupee}
          sub="At purchase price"
          className="col-span-2 md:col-span-1"
        />
      ) : null}
    </section>
  );
}

function LowStockCard({
  shopId,
  query,
  access,
  onStockIn,
  onShowAll,
}: {
  shopId: string;
  query: UseQueryResult<Product[]>;
  access: CatalogAccess;
  onStockIn: (product: Product) => void;
  onShowAll: () => void;
}) {
  return (
    <DashCard aria-labelledby="low-stock-title">
      <CardTitle
        id="low-stock-title"
        title="Low-stock alerts"
        hint="Out of stock first"
        action={
          <Button variant="ghost" size="sm" onClick={onShowAll}>
            Show all low stock
          </Button>
        }
      />
      <div className="mt-4">
        <QueryState
          query={query}
          errorTitle="We couldn't load low-stock alerts"
          loading={<LoadingState label="Loading low-stock alerts…" rows={3} />}
          isEmpty={(list) => list.length === 0}
          empty={
            <EmptyState
              compact
              icon={PackageCheck}
              title="All stocked up"
              description="No product is at or below its low-stock alert."
            />
          }
        >
          {(list) => (
            <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((product) => (
                <li
                  key={product.id}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 bg-card p-3"
                >
                  <ProductThumb product={product} size="sm" />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={productHref(shopId, product.id)}
                      className="block truncate text-sm font-semibold text-foreground hover:text-primary-dark"
                    >
                      {product.name}
                    </Link>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <StockBadge stock={product.stock} unit={product.unit} />
                      <span className="text-xs text-muted-foreground">
                        alert at {product.stock.lowStockThreshold}
                      </span>
                    </div>
                  </div>
                  {access.canStockIn ? (
                    <Button variant="outline" size="sm" onClick={() => onStockIn(product)}>
                      <PackagePlus aria-hidden="true" />
                      Stock in <span className="sr-only">{product.name}</span>
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </QueryState>
      </div>
    </DashCard>
  );
}

interface RowProps {
  shopId: string;
  product: Product;
  access: CatalogAccess;
  onStockIn: (product: Product) => void;
  onAdjust: (product: Product) => void;
}

function StockActions({
  product,
  access,
  onStockIn,
  onAdjust,
  card = false,
}: Omit<RowProps, "shopId"> & { card?: boolean }) {
  return (
    <>
      {access.canStockIn ? (
        card ? (
          <button
            type="button"
            className={`${cardActionClass} flex-1`}
            onClick={() => onStockIn(product)}
          >
            <PackagePlus aria-hidden="true" className="size-4" />
            Stock in <span className="sr-only">{product.name}</span>
          </button>
        ) : (
          <Button variant="outline" size="sm" onClick={() => onStockIn(product)}>
            <PackagePlus aria-hidden="true" />
            Stock in <span className="sr-only">{product.name}</span>
          </Button>
        )
      ) : null}
      {access.canAdjust ? (
        card ? (
          <button type="button" className={cardActionClass} onClick={() => onAdjust(product)}>
            <SlidersHorizontal aria-hidden="true" className="size-4" />
            Adjust <span className="sr-only">{product.name}</span>
          </button>
        ) : (
          <Button variant="ghost" size="sm" onClick={() => onAdjust(product)}>
            <SlidersHorizontal aria-hidden="true" />
            Adjust <span className="sr-only">{product.name}</span>
          </Button>
        )
      ) : null}
    </>
  );
}

function StockRow({ shopId, product, access, onStockIn, onAdjust }: RowProps) {
  const sub = brandAndPack(product);
  return (
    <tr>
      <td>
        <div className="flex items-center gap-3">
          <ProductThumb product={product} size="sm" />
          <div className="min-w-0">
            <Link
              href={productHref(shopId, product.id)}
              className="font-semibold text-foreground hover:text-primary-dark"
            >
              {product.name}
            </Link>
            {sub ? <p className="text-xs text-muted-foreground">{sub}</p> : null}
          </div>
        </div>
      </td>
      <td className="font-mono text-xs text-foreground">{product.sku}</td>
      {access.canViewCost ? (
        <td className="tabular-nums">
          {product.purchasePricePaise === null ? "—" : formatPaise(product.purchasePricePaise)}
        </td>
      ) : null}
      <td className="tabular-nums">{formatPaise(product.sellingPricePaise)}</td>
      <td className="text-right font-semibold text-foreground tabular-nums">
        {product.stock.available.toLocaleString("en-IN")}{" "}
        <span className="text-xs font-normal text-muted-foreground">{product.unit}</span>
      </td>
      <td className="text-right text-muted-foreground tabular-nums">
        {product.stock.lowStockThreshold.toLocaleString("en-IN")}
      </td>
      <td>
        <StockBadge stock={product.stock} unit={product.unit} />
      </td>
      {access.canStockIn || access.canAdjust ? (
        <td className="text-right whitespace-nowrap">
          <div className="flex justify-end gap-1.5">
            <StockActions
              product={product}
              access={access}
              onStockIn={onStockIn}
              onAdjust={onAdjust}
            />
          </div>
        </td>
      ) : null}
    </tr>
  );
}

function StockCard({ shopId, product, access, onStockIn, onAdjust }: RowProps) {
  const sub = brandAndPack(product);
  const hasActions = access.canStockIn || access.canAdjust;
  return (
    <MobileCard
      title={
        <Link href={productHref(shopId, product.id)} className="hover:text-primary-dark">
          {product.name}
        </Link>
      }
      subtitle={sub || undefined}
      badge={<StockBadge stock={product.stock} unit={product.unit} />}
      actions={
        hasActions ? (
          <StockActions
            product={product}
            access={access}
            onStockIn={onStockIn}
            onAdjust={onAdjust}
            card
          />
        ) : undefined
      }
    >
      <CardDetail label="Available">
        <span className="tabular-nums">
          {product.stock.available.toLocaleString("en-IN")} {product.unit}
        </span>
      </CardDetail>
      <CardDetail label="Alert at">
        {product.stock.lowStockThreshold.toLocaleString("en-IN")}
      </CardDetail>
      <CardDetail label="Selling price">{formatPaise(product.sellingPricePaise)}</CardDetail>
      {access.canViewCost && product.purchasePricePaise !== null ? (
        <CardDetail label="Purchase price">{formatPaise(product.purchasePricePaise)}</CardDetail>
      ) : null}
      <CardDetail label="SKU">
        <span className="font-mono text-xs">{product.sku}</span>
      </CardDetail>
    </MobileCard>
  );
}
