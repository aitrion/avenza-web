import { BookOpenCheck } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { MyKhataOverview } from "@/features/account/components/my-khata";

export const metadata: Metadata = { title: "My khata" };

export default function MyKhataPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        icon={BookOpenCheck}
        title="My khata"
        description="What you owe each shop. Pay the shop directly; it records your payment."
      />
      <MyKhataOverview />
    </div>
  );
}
