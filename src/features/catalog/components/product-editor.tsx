"use client";

import { useQuery } from "@tanstack/react-query";
import { Package, PackagePlus, Pencil } from "lucide-react";
import type { Route } from "next";
import { useRouter } from "next/navigation";

import { useToast } from "@/components/feedback/toast";
import { BackLink } from "@/components/layout/back-link";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState, LoadingState, PermissionDeniedState, QueryState } from "@/components/states";
import { hasPermission, PERMISSIONS } from "@/features/auth/permissions";
import { shopSettingsQueries } from "@/features/shop-settings/queries";
import { useActiveMembership } from "@/hooks/use-active-membership";
import { isApiError } from "@/lib/api";

import { catalogAccess } from "../access";
import { catalogQueries } from "../queries";
import type { Product } from "../schemas";
import { productHref } from "./catalog-tabs";
import { ProductForm } from "./product-form";

/** /business/[shopId]/products/new (catalog.manage). New products start at the shop's default GST rate. */
export function NewProduct({ shopId }: { shopId: string }) {
  const router = useRouter();
  const { notify } = useToast();
  const { membership, memberships } = useActiveMembership();
  const access = catalogAccess(membership);
  const canReadShop = hasPermission(membership, PERMISSIONS.shopView);
  const shop = useQuery({
    ...shopSettingsQueries.detail(shopId),
    enabled: access.canManageCatalog && canReadShop,
  });
  const back = <BackLink href={`/business/${shopId}/products` as Route}>All products</BackLink>;

  if (memberships === undefined) return <LoadingState label="Loading shop…" rows={6} />;
  if (!membership || !access.canManageCatalog) {
    return (
      <div className="space-y-5">
        {back}
        <PermissionDeniedState
          title="You can't add products"
          description="Only the shop owner, or someone they allow, can add products."
        />
      </div>
    );
  }
  // Wait for the shop's default GST rate (a failed load falls back to 0%).
  if (canReadShop && shop.isPending) return <LoadingState label="Loading…" rows={6} />;

  function onSaved(product: Product) {
    notify(`${product.name} added.`);
    router.push(productHref(shopId, product.id));
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {back}
      <PageHeader
        icon={PackagePlus}
        title="Add product"
        description="Prices are in rupees. Fields marked * are required."
      />
      <ProductForm
        mode="create"
        shopId={shopId}
        access={access}
        defaultTaxRateBps={shop.data?.settings.tax.defaultTaxRateBps ?? 0}
        cancelHref={`/business/${shopId}/products` as Route}
        onSaved={onSaved}
      />
    </div>
  );
}

/** /business/[shopId]/products/[productId]/edit (catalog.manage; prices need catalog.price.update). */
export function EditProduct({ shopId, productId }: { shopId: string; productId: string }) {
  const router = useRouter();
  const { notify } = useToast();
  const { membership, memberships } = useActiveMembership();
  const access = catalogAccess(membership);
  const product = useQuery({
    ...catalogQueries.product(shopId, productId),
    enabled: access.canManageCatalog,
  });
  const back = <BackLink href={productHref(shopId, productId)}>Back to the product</BackLink>;

  if (memberships === undefined) return <LoadingState label="Loading shop…" rows={6} />;
  if (!membership || !access.canManageCatalog) {
    return (
      <div className="space-y-5">
        {back}
        <PermissionDeniedState
          title="You can't edit products"
          description="Only the shop owner, or someone they allow, can change products."
        />
      </div>
    );
  }

  function onSaved(saved: Product) {
    notify(`${saved.name} saved.`);
    router.push(productHref(shopId, saved.id));
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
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
          {(data) => (
            <>
              <PageHeader
                icon={Pencil}
                title={`Edit ${data.name}`}
                description={`SKU ${data.sku}`}
              />
              <ProductForm
                // A reload after a conflict brings a new version: start the form again from it.
                key={data.version}
                mode="edit"
                shopId={shopId}
                access={access}
                product={data}
                onReload={() => product.refetch()}
                cancelHref={productHref(shopId, productId)}
                onSaved={onSaved}
              />
            </>
          )}
        </QueryState>
      )}
    </div>
  );
}
