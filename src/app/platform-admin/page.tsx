import type { Metadata } from "next";

import { AreaPlaceholder } from "@/components/layout/area-placeholder";

export const metadata: Metadata = { title: "Overview" };

export default function PlatformAdminHomePage() {
  return (
    <AreaPlaceholder
      title="Platform overview"
      description="Onboard shops, manage their status, users and plans, and review the audit log."
      plannedFor="Admin sign-in arrives with the identity and permissions phase; shop onboarding and the shop directory follow in the shop onboarding phase."
    />
  );
}
