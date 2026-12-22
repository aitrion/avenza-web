import { Package } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { LoadingState } from "@/components/states";
import { MyOrdersList } from "@/features/orders/components/my-orders-list";

export const metadata: Metadata = { title: "My orders" };

export default function MyOrdersPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        icon={Package}
        title="My orders"
        description="Online orders from shops on AVENZA. Pay the shop directly; it confirms your payment."
      />
      <Suspense fallback={<LoadingState label="Loading your orders…" rows={4} />}>
        <MyOrdersList />
      </Suspense>
    </div>
  );
}
