import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LoadingState } from "@/components/states";
import { BillView } from "@/features/billing/components/bill-view";
import { objectIdSchema } from "@/validations/common";

export const metadata: Metadata = { title: "Bill" };

export default async function BillPage({ params }: PageProps<"/business/[shopId]/bills/[billId]">) {
  const { shopId, billId } = await params;
  if (!objectIdSchema.safeParse(shopId).success || !objectIdSchema.safeParse(billId).success) {
    notFound();
  }
  return (
    <Suspense fallback={<LoadingState label="Loading bill…" rows={8} />}>
      <BillView shopId={shopId} billId={billId} />
    </Suspense>
  );
}
