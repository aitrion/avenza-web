import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LoadingState } from "@/components/states";
import { MyOrderView } from "@/features/orders/components/my-order-view";
import { objectIdSchema } from "@/validations/common";

export const metadata: Metadata = { title: "Order" };

export default async function MyOrderPage({ params }: PageProps<"/account/orders/[orderId]">) {
  const { orderId } = await params;
  if (!objectIdSchema.safeParse(orderId).success) notFound();
  return (
    <Suspense fallback={<LoadingState label="Loading order…" rows={6} />}>
      <MyOrderView orderId={orderId} />
    </Suspense>
  );
}
