import type { Metadata } from "next";

import { ShopPicker } from "./_components/shop-picker";

export const metadata: Metadata = { title: "Your shops" };

export default function BusinessHomePage() {
  return <ShopPicker />;
}
