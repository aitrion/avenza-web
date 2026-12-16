import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AreaPlaceholder } from "@/components/layout/area-placeholder";
import { objectIdSchema } from "@/validations/common";

export const metadata: Metadata = { title: "Shop workspace" };

/**
 * Fixes the route shape for shop-scoped screens: /business/[shopId]/… mirrors the
 * API's /shops/{shopId}/… so the active shop is explicit in every URL. Nothing is
 * loaded here yet; the backend decides access when real data arrives.
 */
export default async function ShopWorkspacePage({ params }: PageProps<"/business/[shopId]">) {
  const { shopId } = await params;
  if (!objectIdSchema.safeParse(shopId).success) notFound();

  return (
    <AreaPlaceholder
      title="Shop workspace"
      description="The dashboard, POS, orders, products, inventory and settings for one shop."
      plannedFor="Shop screens arrive from the shop onboarding phase onwards. No shop data is loaded yet."
    >
      <p>
        Shop ID from the URL: <span className="font-mono break-all">{shopId}</span>
      </p>
    </AreaPlaceholder>
  );
}
