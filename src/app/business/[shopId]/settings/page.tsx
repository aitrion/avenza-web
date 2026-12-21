import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ShopSettings } from "@/features/shop-settings/components/shop-settings";
import { objectIdSchema } from "@/validations/common";

export const metadata: Metadata = { title: "Shop settings" };

export default async function ShopSettingsPage({
  params,
}: PageProps<"/business/[shopId]/settings">) {
  const { shopId } = await params;
  if (!objectIdSchema.safeParse(shopId).success) notFound();
  return <ShopSettings shopId={shopId} />;
}
