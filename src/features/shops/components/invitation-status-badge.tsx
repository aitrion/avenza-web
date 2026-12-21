import { StatusBadge } from "@/components/data/status-badge";

import type { InvitationStatus } from "../schemas";

const LABELS: Record<InvitationStatus, string> = {
  pending: "Invite pending",
  accepted: "Invite accepted",
  expired: "Invite expired",
};

/** The owner invitation state as icon + text. */
export function InvitationStatusBadge({ status }: { status: InvitationStatus }) {
  const tone = status === "accepted" ? "success" : status === "pending" ? "pending" : "warning";
  return <StatusBadge tone={tone}>{LABELS[status]}</StatusBadge>;
}
