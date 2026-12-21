import {
  ArrowDownRight,
  ArrowUpRight,
  Ban,
  ClipboardCheck,
  Lock,
  PackageOpen,
  PackagePlus,
  RotateCcw,
  ShoppingCart,
  Truck,
  Undo2,
  type LucideIcon,
} from "lucide-react";

import { StatusBadge, type StatusTone } from "@/components/data/status-badge";
import { cn } from "@/lib/utils";

import { movementTypeLabel, type MovementType, type StockMovement } from "../schemas";

const TYPE_STYLE: Record<MovementType, { tone: StatusTone; icon: LucideIcon }> = {
  opening: { tone: "info", icon: PackageOpen },
  stock_in: { tone: "success", icon: PackagePlus },
  sale: { tone: "neutral", icon: ShoppingCart },
  sale_reversal: { tone: "info", icon: Undo2 },
  order_reserve: { tone: "pending", icon: Lock },
  order_release: { tone: "info", icon: RotateCcw },
  order_fulfil: { tone: "neutral", icon: Truck },
  adjust_damage: { tone: "danger", icon: Ban },
  adjust_expiry: { tone: "warning", icon: Ban },
  adjust_count: { tone: "info", icon: ClipboardCheck },
  adjust_other: { tone: "neutral", icon: ClipboardCheck },
  return: { tone: "success", icon: Undo2 },
};

/** The movement's type as an icon + text badge. */
export function MovementTypeBadge({ type }: { type: string }) {
  const style = TYPE_STYLE[type as MovementType] ?? { tone: "neutral" as const, icon: undefined };
  return (
    <StatusBadge tone={style.tone} icon={style.icon}>
      {movementTypeLabel(type)}
    </StatusBadge>
  );
}

/** "+12" in green with an up arrow, "−3" in red with a down arrow (never colour alone). */
export function DeltaValue({ value, className }: { value: number; className?: string }) {
  if (value === 0) {
    return <span className={cn("text-muted-foreground tabular-nums", className)}>0</span>;
  }
  const up = value > 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 font-semibold tabular-nums",
        up ? "text-success-strong" : "text-destructive",
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-4" />{" "}
      <span className="sr-only">{up ? "Added" : "Removed"} </span>
      {up ? "+" : "−"}
      {Math.abs(value).toLocaleString("en-IN")}
    </span>
  );
}

/** The available change, plus a reserved change when there is one (online orders). */
export function MovementDelta({
  movement,
}: {
  movement: Pick<StockMovement, "availableDelta" | "reservedDelta">;
}) {
  return (
    <span className="inline-flex flex-col">
      <DeltaValue value={movement.availableDelta} />
      {movement.reservedDelta !== 0 ? (
        <span className="text-xs text-muted-foreground">
          Reserved {movement.reservedDelta > 0 ? "+" : "−"}
          {Math.abs(movement.reservedDelta)}
        </span>
      ) : null}
    </span>
  );
}
