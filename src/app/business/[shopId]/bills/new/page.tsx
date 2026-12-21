import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BillForm } from "@/features/billing/components/pos/bill-form";
import { objectIdSchema } from "@/validations/common";

export const metadata: Metadata = { title: "New bill" };

export default async function NewBillPage({ params }: PageProps<"/business/[shopId]/bills/new">) {
  const { shopId } = await params;
  if (!objectIdSchema.safeParse(shopId).success) notFound();
  return <BillForm shopId={shopId} />;
}
