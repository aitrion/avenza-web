import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LoadingState } from "@/components/states";
import { InventoryOverview } from "@/features/inventory/components/inventory-overview";
import { objectIdSchema } from "@/validations/common";

export const metadata: Metadata = { title: "Inventory" };

export default async function InventoryPage({ params }: PageProps<"/business/[shopId]/inventory">) {
  const { shopId } = await params;
  if (!objectIdSchema.safeParse(shopId).success) notFound();
  return (
    <Suspense fallback={<LoadingState label="Loading inventory…" rows={6} />}>
      <InventoryOverview shopId={shopId} />
    </Suspense>
  );
}
