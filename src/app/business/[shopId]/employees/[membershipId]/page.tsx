import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EmployeeDetail } from "@/features/employees/components/employee-detail";
import { objectIdSchema } from "@/validations/common";

export const metadata: Metadata = { title: "Employee" };

export default async function EmployeePage({
  params,
}: PageProps<"/business/[shopId]/employees/[membershipId]">) {
  const { shopId, membershipId } = await params;
  if (
    !objectIdSchema.safeParse(shopId).success ||
    !objectIdSchema.safeParse(membershipId).success
  ) {
    notFound();
  }
  return <EmployeeDetail shopId={shopId} membershipId={membershipId} />;
}
