import { StatusBadge } from "@/components/data/status-badge";
import type { UserStatus } from "@/features/auth/schemas";

const LABELS: Record<UserStatus, string> = {
  active: "Active",
  pending_verification: "Email not verified",
  disabled: "Disabled",
};

/** A customer account's status as icon + text. */
export function CustomerStatusBadge({ status }: { status: UserStatus }) {
  const tone = status === "active" ? "success" : status === "disabled" ? "danger" : "pending";
  return <StatusBadge tone={tone}>{LABELS[status]}</StatusBadge>;
}
