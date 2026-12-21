import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CustomerDetail } from "@/features/customers/components/customer-detail";
import { objectIdSchema } from "@/validations/common";

export const metadata: Metadata = { title: "Customer" };

export default async function CustomerPage({
  params,
}: PageProps<"/business/[shopId]/customers/[customerId]">) {
  const { shopId, customerId } = await params;
  if (!objectIdSchema.safeParse(shopId).success || !objectIdSchema.safeParse(customerId).success) {
    notFound();
  }
  return <CustomerDetail shopId={shopId} customerId={customerId} />;
}
