import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EditShop } from "@/features/admin/components/edit-shop";
import { objectIdSchema } from "@/validations/common";

export const metadata: Metadata = { title: "Edit shop" };

export default async function EditShopPage({
  params,
}: PageProps<"/platform-admin/shops/[shopId]/edit">) {
  const { shopId } = await params;
  if (!objectIdSchema.safeParse(shopId).success) notFound();
  return <EditShop shopId={shopId} />;
}
