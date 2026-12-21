import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LoadingState } from "@/components/states";
import { ProductsList } from "@/features/catalog/components/products-list";
import { objectIdSchema } from "@/validations/common";

export const metadata: Metadata = { title: "Products" };

export default async function ProductsPage({ params }: PageProps<"/business/[shopId]/products">) {
  const { shopId } = await params;
  if (!objectIdSchema.safeParse(shopId).success) notFound();
  return (
    <Suspense fallback={<LoadingState label="Loading products…" rows={6} />}>
      <ProductsList shopId={shopId} />
    </Suspense>
  );
}
