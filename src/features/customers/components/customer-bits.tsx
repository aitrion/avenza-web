import { BadgeCheck, CircleCheck, Wallet } from "lucide-react";

import { StatusBadge } from "@/components/data/status-badge";
import { formatPaise } from "@/lib/format/money";
import { cn } from "@/lib/utils";

/** The customer is linked to a registered AVENZA user (D12): their bills reach their account. */
export function AvenzaAccountBadge() {
  return (
    <StatusBadge tone="info" icon={BadgeCheck}>
      AVENZA account
    </StatusBadge>
  );
}

/** "Owes ₹1,200.00" (icon + text) or "No dues". Never colour alone. */
export function KhataBalanceText({
  balancePaise,
  className,
}: {
  balancePaise: number;
  className?: string;
}) {
  if (balancePaise > 0) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 font-semibold text-red-700 tabular-nums",
          className,
        )}
      >
        <Wallet aria-hidden="true" className="size-4" />
        Owes {formatPaise(balancePaise)}
      </span>
    );
  }
  if (balancePaise < 0) {
    return (
      <span
        className={cn("inline-flex items-center gap-1 text-emerald-800 tabular-nums", className)}
      >
        <Wallet aria-hidden="true" className="size-4" />
        Advance {formatPaise(-balancePaise)}
      </span>
    );
  }
  return (
    <span className={cn("inline-flex items-center gap-1 text-muted-foreground", className)}>
      <CircleCheck aria-hidden="true" className="size-4" />
      No dues
    </span>
  );
}
