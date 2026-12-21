import type { Metadata } from "next";

import { PlatformSettingsPage } from "@/features/admin/components/platform-settings";

export const metadata: Metadata = { title: "Settings" };

export default function AdminSettingsPage() {
  return <PlatformSettingsPage />;
}
