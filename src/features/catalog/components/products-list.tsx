"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Package, Pencil, Plus } from "lucide-react";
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
import { filterSelectClass, SearchBar } from "@/components/data/search-bar";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState, LoadingState, PermissionDeniedState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { useActiveMembership } from "@/hooks/use-active-membership";
import { useListParams } from "@/hooks/use-list-params";
import { formatBps } from "@/lib/constants/gst";

import { catalogAccess } from "../access";
import { catalogQueries } from "../queries";
import {
  PRODUCT_SORT_LABELS,
  PRODUCT_SORTS,
  PRODUCT_STATUS_FILTERS,
  PRODUCT_STOCK_FILTERS,
  type Product,
  type ProductSort,
  type ProductStatusFilter,
  type ProductStockFilter,
} from "../schemas";
import { CatalogTabs, editProductHref, newProductHref, productHref } from "./catalog-tabs";
import {
  brandAndPack,
  PriceStack,
  ProductStatusBadge,
  ProductThumb,
  StockBadge,
} from "./product-bits";

const STATUS_TABS = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "all", label: "All" },
] as const satisfies readonly { value: ProductStatusFilter; label: string }[];

const STOCK_LABELS: Record<ProductStockFilter, string> = {
  all: "Any stock",
  in: "In stock",
  low: "Low stock",
  out: "Out of stock",
};

/**
 * /business/[shopId]/products: the catalogue (jai-mata-di admin products look).
 * Everyone with catalog.view sees it; Add and Edit need catalog.manage.
 */
export function ProductsList({ shopId }: { shopId: string }) {
  const { membership, memberships } = useActiveMembership();
  const access = catalogAccess(membership);
  const { params, setParams } = useListParams(
    {
      q: "",
      categoryId: "",
      status: "active" as ProductStatusFilter,
      stock: "all" as ProductStockFilter,
      sort: "name" as ProductSort,
    },
    { status: PRODUCT_STATUS_FILTERS, stock: PRODUCT_STOCK_FILTERS, sort: PRODUCT_SORTS },
  );
  const products = useQuery({
    ...catalogQueries.products(shopId, params),
    enabled: access.canViewCatalog,
  });
  const categories = useQuery({
    ...catalogQueries.categories(shopId),
    enabled: access.canViewCatalog,
  });

  if (memberships === undefined) return <LoadingState label="Loading shop…" rows={6} />;
  if (!membership || !access.canViewCatalog) {
    return (
      <PermissionDeniedState
        title="You can't see this shop's products"
        action={
          <Button asChild variant="outline">
            <Link href={`/business/${shopId}` as Route}>Back to the dashboard</Link>
          </Button>
        }
      />
    );
  }

  const filtered =
    params.q !== "" ||
    params.categoryId !== "" ||
    params.stock !== "all" ||
    params.status !== "active";
  const addButton = access.canManageCatalog ? (
    <Button asChild>
      <Link href={newProductHref(shopId)}>
        <Plus aria-hidden="true" />
        Add product
      </Link>
    </Button>
  ) : null;

  return (
    <div className="space-y-5">
      <PageHeader
        icon={Package}
        title="Products"
        description="Everything you sell: prices, GST, codes and stock."
        actions={addButton}
      />
      <CatalogTabs shopId={shopId} current="products" />

      <SearchBar
        key={params.q}
        label="Search products"
        placeholder="Name, brand, SKU or barcode"
        defaultValue={params.q}
        onSearch={(q) => setParams({ q })}
        filters={
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <label htmlFor="product-category" className="sr-only">
              Category
            </label>
            <select
              id="product-category"
              value={params.categoryId}
              onChange={(event) => setParams({ categoryId: event.target.value })}
              className={filterSelectClass}
            >
              <option value="">All categories</option>
              {(categories.data ?? []).map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <label htmlFor="product-stock" className="sr-only">
              Stock level
            </label>
            <select
              id="product-stock"
              value={params.stock}
              onChange={(event) => setParams({ stock: event.target.value as ProductStockFilter })}
              className={filterSelectClass}
            >
              {PRODUCT_STOCK_FILTERS.map((stock) => (
                <option key={stock} value={stock}>
                  {STOCK_LABELS[stock]}
                </option>
              ))}
            </select>
            <label htmlFor="product-sort" className="sr-only">
              Sort products
            </label>
            <select
              id="product-sort"
              value={params.sort}
              onChange={(event) => setParams({ sort: event.target.value as ProductSort })}
              className={`${filterSelectClass} col-span-2`}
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

      <FilterTabs
        label="Filter products by status"
        tabs={STATUS_TABS}
        value={params.status}
        onChange={(status) => setParams({ status })}
      />

      <QueryState
        query={products}
        errorTitle="We couldn't load products"
        loading={<LoadingState label="Loading products…" rows={6} />}
        isEmpty={(page) => page.data.length === 0}
        empty={
          <EmptyState
            icon={Package}
            title={filtered ? "No products match" : "No products yet"}
            description={
              filtered
                ? "Try another search or filter."
                : access.canManageCatalog
                  ? "Add the products you sell, with prices, GST and opening stock."
                  : "The shop owner hasn't added any products yet."
            }
            action={
              filtered ? (
                <Button
                  variant="outline"
                  onClick={() =>
                    setParams({ q: "", categoryId: "", stock: "all", status: "active" })
                  }
                >
                  Clear filters
                </Button>
              ) : (
                addButton
              )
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
            <MobileList label="Products">
              {page.data.map((product) => (
                <ProductCard
                  key={product.id}
                  shopId={shopId}
                  product={product}
                  canEdit={access.canManageCatalog}
                />
              ))}
            </MobileList>
            <DesktopTable>
              <table>
                <caption className="sr-only">Products</caption>
                <thead>
                  <tr>
                    <th scope="col">Product</th>
                    <th scope="col">SKU / barcode</th>
                    <th scope="col">Category</th>
                    <th scope="col">Price</th>
                    <th scope="col">GST</th>
                    <th scope="col">Stock</th>
                    <th scope="col">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {page.data.map((product) => (
                    <ProductRow
                      key={product.id}
                      shopId={shopId}
                      product={product}
                      canEdit={access.canManageCatalog}
                    />
                  ))}
                </tbody>
              </table>
            </DesktopTable>
            <Pagination
              label="Products pages"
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

interface ItemProps {
  shopId: string;
  product: Product;
  canEdit: boolean;
}

function ProductRow({ shopId, product, canEdit }: ItemProps) {
  const sub = brandAndPack(product);
  return (
    <tr>
      <td>
        <div className="flex items-center gap-3">
          <ProductThumb product={product} />
          <div className="min-w-0">
            <Link
              href={productHref(shopId, product.id)}
              className="font-semibold text-foreground hover:text-primary-dark"
            >
              {product.name}
            </Link>
            {sub ? <p className="text-xs text-muted-foreground">{sub}</p> : null}
            {product.status === "inactive" ? (
              <div className="mt-1">
                <ProductStatusBadge status="inactive" />
              </div>
            ) : null}
          </div>
        </div>
      </td>
      <td>
        <p className="font-mono text-xs text-foreground">{product.sku}</p>
        {product.barcode ? (
          <p className="font-mono text-xs text-muted-foreground">{product.barcode}</p>
        ) : null}
      </td>
      <td className="text-muted-foreground">{product.categoryName ?? "—"}</td>
      <td>
        <PriceStack product={product} />
      </td>
      <td className="whitespace-nowrap text-muted-foreground">{formatBps(product.taxRateBps)}</td>
      <td>
        <StockBadge stock={product.stock} unit={product.unit} />
      </td>
      <td className="text-right whitespace-nowrap">
        {canEdit ? (
          <Link
            href={editProductHref(shopId, product.id)}
            className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-primary-dark hover:bg-accent"
          >
            <Pencil aria-hidden="true" className="size-4" />
            Edit <span className="sr-only">{product.name}</span>
          </Link>
        ) : null}
        <Link
          href={productHref(shopId, product.id)}
          className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-primary-dark hover:bg-accent"
        >
          View
          <ChevronRight aria-hidden="true" className="size-4" />{" "}
          <span className="sr-only">{product.name}</span>
        </Link>
      </td>
    </tr>
  );
}

function ProductCard({ shopId, product, canEdit }: ItemProps) {
  const sub = brandAndPack(product);
  return (
    <MobileCard
      title={
        <span className="flex items-center gap-3">
          <ProductThumb product={product} />
          <span className="min-w-0">
            <span className="block">{product.name}</span>
            {sub ? (
              <span className="block text-sm font-normal text-muted-foreground">{sub}</span>
            ) : null}
          </span>
        </span>
      }
      badge={<StockBadge stock={product.stock} unit={product.unit} />}
      actions={
        <>
          <Link href={productHref(shopId, product.id)} className={`${cardActionClass} flex-1`}>
            View <span className="sr-only">{product.name}</span>
          </Link>
          {canEdit ? (
            <Link href={editProductHref(shopId, product.id)} className={cardActionClass}>
              <Pencil aria-hidden="true" className="size-4" />
              Edit <span className="sr-only">{product.name}</span>
            </Link>
          ) : null}
        </>
      }
    >
      <CardDetail label="Price">
        <PriceStack product={product} />
      </CardDetail>
      <CardDetail label="GST">{formatBps(product.taxRateBps)}</CardDetail>
      <CardDetail label="SKU">
        <span className="font-mono text-xs">{product.sku}</span>
      </CardDetail>
      {product.barcode ? (
        <CardDetail label="Barcode">
          <span className="font-mono text-xs">{product.barcode}</span>
        </CardDetail>
      ) : null}
      {product.status === "inactive" ? (
        <CardDetail label="Status" wide>
          <ProductStatusBadge status="inactive" />
        </CardDetail>
      ) : null}
    </MobileCard>
  );
}
