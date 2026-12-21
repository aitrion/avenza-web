import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LoadingState } from "@/components/states";
import { EmployeesList } from "@/features/employees/components/employees-list";
import { objectIdSchema } from "@/validations/common";

export const metadata: Metadata = { title: "Employees" };

export default async function EmployeesPage({ params }: PageProps<"/business/[shopId]/employees">) {
  const { shopId } = await params;
  if (!objectIdSchema.safeParse(shopId).success) notFound();
  return (
    <Suspense fallback={<LoadingState label="Loading employees…" rows={5} />}>
      <EmployeesList shopId={shopId} />
    </Suspense>
  );
}
