import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ProductDetail } from "@/features/catalog/components/product-detail";
import { objectIdSchema } from "@/validations/common";

export const metadata: Metadata = { title: "Product" };

export default async function ProductPage({
  params,
}: PageProps<"/business/[shopId]/products/[productId]">) {
  const { shopId, productId } = await params;
  if (!objectIdSchema.safeParse(shopId).success || !objectIdSchema.safeParse(productId).success) {
    notFound();
  }
  return <ProductDetail shopId={shopId} productId={productId} />;
}
