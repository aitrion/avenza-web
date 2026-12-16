import type { Metadata } from "next";

import { AreaPlaceholder } from "@/components/layout/area-placeholder";

export const metadata: Metadata = { title: "Shops" };

/** Shop picker: lists the signed-in user's shops once auth and memberships exist. */
export default function BusinessHomePage() {
  return (
    <AreaPlaceholder
      title="Your shops"
      description="Choose the shop you want to work in. Every business screen works on one shop at a time."
      plannedFor="Sign-in and the list of your shops arrive with the identity and permissions phase. Each shop then opens at /business/<shop ID>."
    />
  );
}
