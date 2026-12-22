import { ShieldCheck } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { RequireAuth } from "@/features/auth/components/require-auth";
import { CheckoutView } from "@/features/orders/components/checkout-view";

export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };

/** Needs a signed-in customer; signed-out visitors come back here after logging in. */
export default function CheckoutPage() {
  return (
    <div className="max-w-wrap space-y-5 container-px py-6 sm:py-10">
      <PageHeader
        icon={ShieldCheck}
        title="Checkout"
        description="Check your order, choose pickup or delivery and how you'll pay the shop."
      />
      <RequireAuth requirement="signed-in">
        <CheckoutView />
      </RequireAuth>
    </div>
  );
}
