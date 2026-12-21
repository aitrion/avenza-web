import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { objectIdSchema } from "@/validations/common";

import { ShopDashboard } from "../_components/shop-dashboard";

export const metadata: Metadata = { title: "Dashboard" };

/**
 * Shop-scoped screens live under /business/[shopId]/…, mirroring the API's
 * /shops/{shopId}/…, so the active shop is explicit in every URL. The ID format is
 * checked here; membership is checked against GET /me/memberships for usability,
 * and the backend decides real access.
 */
export default async function ShopDashboardPage({ params }: PageProps<"/business/[shopId]">) {
  const { shopId } = await params;
  if (!objectIdSchema.safeParse(shopId).success) notFound();
  return <ShopDashboard />;
}
