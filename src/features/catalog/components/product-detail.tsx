"use client";

import { useQuery } from "@tanstack/react-query";
import {
  CirclePlay,
  CircleOff,
  History,
  Package,
  PackagePlus,
  Pencil,
  SlidersHorizontal,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useState } from "react";

import { CardTitle, DashCard } from "@/components/dashboard";
import { DetailItem, DetailList } from "@/components/data/detail-list";
import { StatusBadge } from "@/components/data/status-badge";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { useToast } from "@/components/feedback/toast";
import { formatMonthYear } from "@/components/forms/month-year-input";
import { BackLink } from "@/components/layout/back-link";
import { EmptyState, LoadingState, PermissionDeniedState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { MovementsTable } from "@/features/inventory/components/movements-table";
import { useStockDialogs } from "@/features/inventory/components/stock-dialogs";
import { inventoryQueries } from "@/features/inventory/queries";
import { useActiveMembership } from "@/hooks/use-active-membership";
import { describeApiError, isApiError } from "@/lib/api";
import { formatBps } from "@/lib/constants/gst";
import { formatDateTime } from "@/lib/format/date";
import { formatPaise } from "@/lib/format/money";

import { catalogAccess, type CatalogAccess } from "../access";
import { useSetProductActiveMutation } from "../hooks";
import { catalogQueries } from "../queries";
import { PRODUCT_UNIT_LABELS, type Product } from "../schemas";
import { editProductHref } from "./catalog-tabs";
import { brandAndPack, ProductStatusBadge, ProductThumb, StockBadge } from "./product-bits";

const RECENT_MOVEMENTS = 10;

/** /business/[shopId]/products/[productId]: details, stock, recent movements and quick actions. */
export function ProductDetail({ shopId, productId }: { shopId: string; productId: string }) {
  const { membership, memberships } = useActiveMembership();
  const access = catalogAccess(membership);
  const product = useQuery({
    ...catalogQueries.product(shopId, productId),
    enabled: access.canViewCatalog,
  });
  const back = <BackLink href={`/business/${shopId}/products` as Route}>All products</BackLink>;

  if (memberships === undefined) return <LoadingState label="Loading shop…" rows={6} />;
  if (!membership || !access.canViewCatalog) {
    return (
      <div className="space-y-5">
        {back}
        <PermissionDeniedState title="You can't see this shop's products" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {back}
      {product.isError && isApiError(product.error) && product.error.code === "not_found" ? (
        <EmptyState
          icon={Package}
          title="Product not found"
          description="It may have been removed, or the link is for another shop."
        />
      ) : (
        <QueryState
          query={product}
          errorTitle="We couldn't load this product"
          loading={<LoadingState label="Loading product…" rows={8} />}
        >
          {(data) => <ProductDetailBody shopId={shopId} product={data} access={access} />}
        </QueryState>
      )}
    </div>
  );
}

function ProductDetailBody({
  shopId,
  product,
  access,
}: {
  shopId: string;
  product: Product;
  access: CatalogAccess;
}) {
  const { notify } = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const setActive = useSetProductActiveMutation(shopId, product.id);
  const stockDialogs = useStockDialogs(shopId, access.canViewCost);
  const active = product.status === "active";
  const sub = brandAndPack(product);

  function toggleActive() {
    setActive.mutate(!active, {
      onSuccess: (saved) => {
        setConfirmOpen(false);
        notify(
          saved.status === "active"
            ? `${saved.name} is active again and can be billed.`
            : `${saved.name} is inactive. It can't be billed or ordered.`,
        );
      },
    });
  }

  const hasActions = access.canManageCatalog || access.canStockIn || access.canAdjust;

  return (
    <>
      <div className="flex flex-col gap-4 card-surface p-4 sm:flex-row sm:items-start sm:justify-between sm:p-6">
        <div className="flex min-w-0 items-center gap-4">
          <ProductThumb product={product} size="xl" />
          <div className="min-w-0">
            <h1 className="text-[clamp(1.375rem,1vw+1.1rem,1.875rem)] leading-tight break-words">
              {product.name}
            </h1>
            {sub ? <p className="text-sm text-muted-foreground">{sub}</p> : null}
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <ProductStatusBadge status={product.status} />
              <StockBadge stock={product.stock} unit={product.unit} />
              {product.categoryName ? (
                <StatusBadge tone="neutral" icon={null}>
                  {product.categoryName}
                </StatusBadge>
              ) : null}
            </div>
          </div>
        </div>
        {hasActions ? (
          <div className="flex flex-wrap gap-2 sm:justify-end">
            {access.canStockIn && active ? (
              <Button onClick={() => stockDialogs.openStockIn(product)}>
                <PackagePlus aria-hidden="true" />
                Stock in
              </Button>
            ) : null}
            {access.canAdjust ? (
              <Button variant="outline" onClick={() => stockDialogs.openAdjust(product)}>
                <SlidersHorizontal aria-hidden="true" />
                Adjust
              </Button>
            ) : null}
            {access.canManageCatalog ? (
              <>
                <Button asChild variant="outline">
                  <Link href={editProductHref(shopId, product.id)}>
                    <Pencil aria-hidden="true" />
                    Edit
                  </Link>
                </Button>
                {active ? (
                  <Button variant="ghost" onClick={() => setConfirmOpen(true)}>
                    <CircleOff aria-hidden="true" />
                    Deactivate
                  </Button>
                ) : (
                  <Button variant="outline" onClick={() => setConfirmOpen(true)}>
                    <CirclePlay aria-hidden="true" />
                    Activate
                  </Button>
                )}
              </>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
        <DashCard aria-labelledby="product-info-title" className="lg:col-span-2">
          <CardTitle id="product-info-title" title="Details" />
          <DetailList className="mt-4" columns={3}>
            <DetailItem label="Selling price">{formatPaise(product.sellingPricePaise)}</DetailItem>
            <DetailItem label="MRP">
              {product.mrpPaise === null ? null : formatPaise(product.mrpPaise)}
            </DetailItem>
            {access.canViewCost ? (
              <DetailItem label="Purchase price">
                {product.purchasePricePaise === null
                  ? null
                  : formatPaise(product.purchasePricePaise)}
              </DetailItem>
            ) : null}
            <DetailItem label="GST rate">{formatBps(product.taxRateBps)}</DetailItem>
            <DetailItem label="HSN code" mono>
              {product.hsnCode}
            </DetailItem>
            <DetailItem label="SKU" mono>
              {product.sku}
            </DetailItem>
            <DetailItem label="Barcode" mono>
              {product.barcode}
            </DetailItem>
            <DetailItem label="Unit">{PRODUCT_UNIT_LABELS[product.unit]}</DetailItem>
            <DetailItem label="Pack size">{product.packSize}</DetailItem>
            <DetailItem label="Batch no.">{product.batchNo}</DetailItem>
            <DetailItem label="Expiry">{formatMonthYear(product.expiryDate)}</DetailItem>
            <DetailItem label="On the marketplace">
              {product.marketplaceVisible ? "Shown" : "Hidden"}
            </DetailItem>
            <DetailItem label="Last updated">{formatDateTime(product.updatedAt)}</DetailItem>
            <DetailItem label="Description" wide>
              {product.description}
            </DetailItem>
          </DetailList>
        </DashCard>

        <DashCard aria-labelledby="product-stock-title">
          <CardTitle id="product-stock-title" title="Stock" hint={`Counted in ${product.unit}`} />
          <p className="mt-4 text-4xl font-bold tracking-tight text-foreground tabular-nums">
            {product.stock.available.toLocaleString("en-IN")}
            <span className="ml-1.5 text-base font-medium text-muted-foreground">available</span>
          </p>
          <div className="mt-2">
            <StockBadge stock={product.stock} unit={product.unit} />
          </div>
          <DetailList className="mt-4" columns={1}>
            <DetailItem label="Reserved for online orders">
              {product.stock.reserved.toLocaleString("en-IN")}
            </DetailItem>
            <DetailItem label="Low-stock alert at">
              {product.stock.lowStockThreshold.toLocaleString("en-IN")}
            </DetailItem>
          </DetailList>
        </DashCard>
      </div>

      {access.canViewInventory ? <RecentMovements shopId={shopId} productId={product.id} /> : null}

      {stockDialogs.dialogs}

      {access.canManageCatalog ? (
        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={(open) => {
            setConfirmOpen(open);
            if (!open) setActive.reset();
          }}
          title={active ? `Deactivate ${product.name}?` : `Activate ${product.name}?`}
          description={
            active
              ? "It stays in your records and stock history but can't be billed or ordered, and it leaves the marketplace."
              : "It can be billed again and, if marked visible, appears on the marketplace."
          }
          confirmLabel={active ? "Deactivate" : "Activate"}
          pendingLabel={active ? "Deactivating…" : "Activating…"}
          destructive={active}
          pending={setActive.isPending}
          error={setActive.isError ? describeApiError(setActive.error).message : null}
          onConfirm={toggleActive}
        />
      ) : null}
    </>
  );
}

function RecentMovements({ shopId, productId }: { shopId: string; productId: string }) {
  const movements = useQuery(
    inventoryQueries.movements(shopId, {
      productId,
      type: "all",
      from: "",
      to: "",
      page: 1,
      pageSize: RECENT_MOVEMENTS,
    }),
  );
  return (
    <DashCard aria-labelledby="product-movements-title">
      <CardTitle
        id="product-movements-title"
        title="Recent stock movements"
        hint="Newest first"
        link={{
          href: `/business/${shopId}/inventory/movements?productId=${productId}` as Route,
          label: "All movements",
        }}
      />
      <div className="mt-4">
        <QueryState
          query={movements}
          errorTitle="We couldn't load the stock history"
          loading={<LoadingState label="Loading stock history…" rows={4} />}
          isEmpty={(page) => page.data.length === 0}
          empty={
            <EmptyState
              compact
              icon={History}
              title="No stock movements yet"
              description="Stock in, sales and adjustments will show here."
            />
          }
        >
          {(page) => (
            <MovementsTable
              shopId={shopId}
              movements={page.data}
              showProduct={false}
              caption="Recent stock movements"
            />
          )}
        </QueryState>
      </div>
    </DashCard>
  );
}
