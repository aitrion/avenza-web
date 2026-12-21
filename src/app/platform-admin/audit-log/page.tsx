import type { Metadata } from "next";
import { Suspense } from "react";

import { LoadingState } from "@/components/states";
import { AuditLog } from "@/features/admin/components/audit-log";

export const metadata: Metadata = { title: "Audit log" };

export default function AdminAuditLogPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading activity…" rows={8} />}>
      <AuditLog />
    </Suspense>
  );
}
