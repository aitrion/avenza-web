import type { Metadata } from "next";

import { AdminDashboard } from "@/features/admin/components/admin-dashboard";

export const metadata: Metadata = { title: "Dashboard" };

export default function PlatformAdminHomePage() {
  return <AdminDashboard />;
}
