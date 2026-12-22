import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MyShopKhata } from "@/features/account/components/my-khata";
import { objectIdSchema } from "@/validations/common";

export const metadata: Metadata = { title: "Khata" };

export default async function MyShopKhataPage({ params }: PageProps<"/account/khata/[shopId]">) {
  const { shopId } = await params;
  if (!objectIdSchema.safeParse(shopId).success) notFound();
  return <MyShopKhata shopId={shopId} />;
}
