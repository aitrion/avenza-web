import { ShoppingBag } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { CartView } from "@/features/cart/components/cart-view";

export const metadata: Metadata = { title: "Your cart", robots: { index: false, follow: false } };

export default function CartPage() {
  return (
    <div className="max-w-wrap space-y-5 container-px py-6 sm:py-10">
      <PageHeader
        icon={ShoppingBag}
        title="Your cart"
        description="One shop per order. Change quantities here, then check out."
      />
      <CartView />
    </div>
  );
}
