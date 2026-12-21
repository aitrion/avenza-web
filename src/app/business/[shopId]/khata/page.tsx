import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LoadingState } from "@/components/states";
import { KhataOverview } from "@/features/khata/components/khata-overview";
import { objectIdSchema } from "@/validations/common";

export const metadata: Metadata = { title: "Khata" };

export default async function KhataPage({ params }: PageProps<"/business/[shopId]/khata">) {
  const { shopId } = await params;
  if (!objectIdSchema.safeParse(shopId).success) notFound();
  return (
    <Suspense fallback={<LoadingState label="Loading khata…" rows={6} />}>
      <KhataOverview shopId={shopId} />
    </Suspense>
  );
}
