import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ShopDetail } from "@/features/admin/components/shop-detail";
import { objectIdSchema } from "@/validations/common";

export const metadata: Metadata = { title: "Shop" };

export default async function AdminShopPage({
  params,
}: PageProps<"/platform-admin/shops/[shopId]">) {
  const { shopId } = await params;
  if (!objectIdSchema.safeParse(shopId).success) notFound();
  return <ShopDetail shopId={shopId} />;
}
