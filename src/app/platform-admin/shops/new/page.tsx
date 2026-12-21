import type { Metadata } from "next";

import { OnboardShop } from "@/features/admin/components/onboard-shop";

export const metadata: Metadata = { title: "Onboard a shop" };

export default function OnboardShopPage() {
  return <OnboardShop />;
}
