import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KhataAccountPage } from "@/features/khata/components/khata-account-page";
import { objectIdSchema } from "@/validations/common";

export const metadata: Metadata = { title: "Khata ledger" };

export default async function CustomerKhataPage({
  params,
}: PageProps<"/business/[shopId]/khata/[customerId]">) {
  const { shopId, customerId } = await params;
  if (!objectIdSchema.safeParse(shopId).success || !objectIdSchema.safeParse(customerId).success) {
    notFound();
  }
  return <KhataAccountPage shopId={shopId} customerId={customerId} />;
}
