import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EditProduct } from "@/features/catalog/components/product-editor";
import { objectIdSchema } from "@/validations/common";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage({
  params,
}: PageProps<"/business/[shopId]/products/[productId]/edit">) {
  const { shopId, productId } = await params;
  if (!objectIdSchema.safeParse(shopId).success || !objectIdSchema.safeParse(productId).success) {
    notFound();
  }
  return <EditProduct shopId={shopId} productId={productId} />;
}
