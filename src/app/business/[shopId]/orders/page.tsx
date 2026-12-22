import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LoadingState } from "@/components/states";
import { ShopOrdersPage } from "@/features/orders/components/shop-orders-page";
import { objectIdSchema } from "@/validations/common";

export const metadata: Metadata = { title: "Online orders" };

export default async function OrdersPage({ params }: PageProps<"/business/[shopId]/orders">) {
  const { shopId } = await params;
  if (!objectIdSchema.safeParse(shopId).success) notFound();
  return (
    <Suspense fallback={<LoadingState label="Loading orders…" rows={6} />}>
      <ShopOrdersPage shopId={shopId} />
    </Suspense>
  );
}
