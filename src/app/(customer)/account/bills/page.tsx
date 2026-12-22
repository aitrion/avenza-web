import { ReceiptText } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { LoadingState } from "@/components/states";
import { MyBillsList } from "@/features/account/components/my-bills";

export const metadata: Metadata = { title: "My bills" };

export default function MyBillsPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        icon={ReceiptText}
        title="My bills"
        description="Bills from every shop that bills you with your phone number or email."
      />
      <Suspense fallback={<LoadingState label="Loading your bills…" rows={5} />}>
        <MyBillsList />
      </Suspense>
    </div>
  );
}
