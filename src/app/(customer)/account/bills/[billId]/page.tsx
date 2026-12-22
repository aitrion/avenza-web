import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LoadingState } from "@/components/states";
import { MyBillView } from "@/features/account/components/my-bill-view";
import { objectIdSchema } from "@/validations/common";

export const metadata: Metadata = { title: "Bill" };

export default async function MyBillPage({ params }: PageProps<"/account/bills/[billId]">) {
  const { billId } = await params;
  if (!objectIdSchema.safeParse(billId).success) notFound();
  return (
    <Suspense fallback={<LoadingState label="Loading bill…" rows={8} />}>
      <MyBillView billId={billId} />
    </Suspense>
  );
}
