import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LoadingState } from "@/components/states";
import { CustomersList } from "@/features/customers/components/customers-list";
import { objectIdSchema } from "@/validations/common";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage({ params }: PageProps<"/business/[shopId]/customers">) {
  const { shopId } = await params;
  if (!objectIdSchema.safeParse(shopId).success) notFound();
  return (
    <Suspense fallback={<LoadingState label="Loading customers…" rows={6} />}>
      <CustomersList shopId={shopId} />
    </Suspense>
  );
}
