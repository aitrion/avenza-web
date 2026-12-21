import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LoadingState } from "@/components/states";
import { MovementsList } from "@/features/inventory/components/movements-list";
import { objectIdSchema } from "@/validations/common";

export const metadata: Metadata = { title: "Stock movements" };

export default async function StockMovementsPage({
  params,
}: PageProps<"/business/[shopId]/inventory/movements">) {
  const { shopId } = await params;
  if (!objectIdSchema.safeParse(shopId).success) notFound();
  return (
    <Suspense fallback={<LoadingState label="Loading stock movements…" rows={6} />}>
      <MovementsList shopId={shopId} />
    </Suspense>
  );
}
