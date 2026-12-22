import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LoadingState } from "@/components/states";
import { ReportsView } from "@/features/reports/components/reports-view";
import { objectIdSchema } from "@/validations/common";

export const metadata: Metadata = { title: "Reports" };

export default async function ReportsPage({ params }: PageProps<"/business/[shopId]/reports">) {
  const { shopId } = await params;
  if (!objectIdSchema.safeParse(shopId).success) notFound();
  return (
    <Suspense fallback={<LoadingState label="Loading reports…" rows={6} />}>
      <ReportsView shopId={shopId} />
    </Suspense>
  );
}
