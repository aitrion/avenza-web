import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CustomerDetail } from "@/features/admin/components/customer-detail";
import { objectIdSchema } from "@/validations/common";

export const metadata: Metadata = { title: "Customer" };

export default async function AdminCustomerPage({
  params,
}: PageProps<"/platform-admin/customers/[userId]">) {
  const { userId } = await params;
  if (!objectIdSchema.safeParse(userId).success) notFound();
  return <CustomerDetail userId={userId} />;
}
