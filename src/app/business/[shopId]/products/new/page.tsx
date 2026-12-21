import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { NewProduct } from "@/features/catalog/components/product-editor";
import { objectIdSchema } from "@/validations/common";

export const metadata: Metadata = { title: "Add product" };

export default async function NewProductPage({
  params,
}: PageProps<"/business/[shopId]/products/new">) {
  const { shopId } = await params;
  if (!objectIdSchema.safeParse(shopId).success) notFound();
  return <NewProduct shopId={shopId} />;
}
