import type { Metadata } from "next";
import { Suspense } from "react";

import { LoadingState } from "@/components/states";
import { ShopsList } from "@/features/admin/components/shops-list";

export const metadata: Metadata = { title: "Shops" };

/** The list keeps its search, filter, sort and page in the URL (useSearchParams needs Suspense). */
export default function AdminShopsPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading shops…" rows={6} />}>
      <ShopsList />
    </Suspense>
  );
}
