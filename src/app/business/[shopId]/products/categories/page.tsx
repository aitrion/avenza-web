import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LoadingState } from "@/components/states";
import { CategoriesManager } from "@/features/catalog/components/categories-manager";
import { objectIdSchema } from "@/validations/common";

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage({
  params,
}: PageProps<"/business/[shopId]/products/categories">) {
  const { shopId } = await params;
  if (!objectIdSchema.safeParse(shopId).success) notFound();
  return (
    <Suspense fallback={<LoadingState label="Loading categories…" rows={5} />}>
      <CategoriesManager shopId={shopId} />
    </Suspense>
  );
}
