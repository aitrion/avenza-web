import type { Metadata } from "next";
import { Suspense } from "react";

import { LoadingState } from "@/components/states";
import { CustomersList } from "@/features/admin/components/customers-list";

export const metadata: Metadata = { title: "Customers" };

export default function AdminCustomersPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading customers…" rows={6} />}>
      <CustomersList />
    </Suspense>
  );
}
