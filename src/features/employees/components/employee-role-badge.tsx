import { Crown, UserRound } from "lucide-react";

import { StatusBadge } from "@/components/data/status-badge";
import type { ShopRole } from "@/features/auth/schemas";

/** Owner or employee, as icon + text. */
export function EmployeeRoleBadge({ role }: { role: ShopRole }) {
  return role === "owner" ? (
    <StatusBadge tone="info" icon={Crown}>
      Owner
    </StatusBadge>
  ) : (
    <StatusBadge tone="neutral" icon={UserRound}>
      Employee
    </StatusBadge>
  );
}
