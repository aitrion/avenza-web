import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LoadingState } from "@/components/states";
import { BillsList } from "@/features/billing/components/bills-list";
import { objectIdSchema } from "@/validations/common";

export const metadata: Metadata = { title: "Bills" };

export default async function BillsPage({ params }: PageProps<"/business/[shopId]/bills">) {
  const { shopId } = await params;
  if (!objectIdSchema.safeParse(shopId).success) notFound();
  return (
    <Suspense fallback={<LoadingState label="Loading bills…" rows={6} />}>
      <BillsList shopId={shopId} />
    </Suspense>
  );
}
