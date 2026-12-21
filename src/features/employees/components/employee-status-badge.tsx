import { Ban, MailQuestion } from "lucide-react";

import { StatusBadge } from "@/components/data/status-badge";

import type { EmployeeStatus } from "../schemas";

/** Employee status as icon + text. */
export function EmployeeStatusBadge({ status }: { status: EmployeeStatus }) {
  if (status === "active") return <StatusBadge tone="success">Active</StatusBadge>;
  if (status === "invited") {
    return (
      <StatusBadge tone="pending" icon={MailQuestion}>
        Invited
      </StatusBadge>
    );
  }
  return (
    <StatusBadge tone="danger" icon={Ban}>
      Disabled
    </StatusBadge>
  );
}
