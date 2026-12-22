import type { Metadata } from "next";
import { Suspense } from "react";

import { LoadingState } from "@/components/states";
import { PriceCompare } from "@/features/marketplace/components/price-compare";

export const metadata: Metadata = {
  title: "Compare prices",
  description: "Compare a product's price at every AVENZA shop near your PIN code.",
};

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <LoadingState label="Loading…" rows={4} className="max-w-wrap container-px py-10" />
      }
    >
      <PriceCompare />
    </Suspense>
  );
}
