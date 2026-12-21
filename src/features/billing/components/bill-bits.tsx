import { Ban, CheckCircle2, CircleDashed, CircleDot, type LucideIcon } from "lucide-react";

import { StatusBadge, type StatusTone } from "@/components/data/status-badge";

import { PAYMENT_STATUS_LABELS, type PaymentStatus } from "../schemas";

const PAYMENT_STYLE: Record<PaymentStatus, { tone: StatusTone; icon: LucideIcon }> = {
  paid: { tone: "success", icon: CheckCircle2 },
  partial: { tone: "warning", icon: CircleDot },
  pending: { tone: "danger", icon: CircleDashed },
};

/** Paid / Partly paid / Pending, always icon plus text. */
export function PaymentStatusBadge({ status }: { status: string }) {
  const style = PAYMENT_STYLE[status as PaymentStatus] ?? { tone: "neutral" as const };
  return (
    <StatusBadge tone={style.tone} icon={"icon" in style ? style.icon : undefined}>
      {PAYMENT_STATUS_LABELS[status as PaymentStatus] ?? status}
    </StatusBadge>
  );
}

/** Shown only for cancelled bills; a completed bill needs no badge. */
export function BillStatusBadge({ status }: { status: string }) {
  if (status !== "cancelled") return null;
  return (
    <StatusBadge tone="neutral" icon={Ban}>
      Cancelled
    </StatusBadge>
  );
}
