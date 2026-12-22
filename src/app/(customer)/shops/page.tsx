import type { Metadata } from "next";
import { Suspense } from "react";

import { LoadingState } from "@/components/states";
import { ShopsBrowser } from "@/features/marketplace/components/shops-browser";

export const metadata: Metadata = {
  title: "Find shops",
  description: "Find AVENZA shops near your PIN code, compare prices and order for pickup.",
};

export default function ShopsPage() {
  return (
    <Suspense
      fallback={
        <LoadingState label="Loading shops…" rows={6} className="max-w-wrap container-px py-10" />
      }
    >
      <ShopsBrowser />
    </Suspense>
  );
}
