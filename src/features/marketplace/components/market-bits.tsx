import { Bike, CheckCircle2, Eye, MapPin, PackageX, Store, TriangleAlert } from "lucide-react";

import { StatusBadge } from "@/components/data/status-badge";

import { STOCK_LABELS, type StockLevel } from "../schemas";

/** "In stock" / "Only a few left" / "Out of stock": icon and text, never an exact count. */
export function StockBadge({ level }: { level: StockLevel }) {
  if (level === "out") {
    return (
      <StatusBadge tone="neutral" icon={PackageX}>
        {STOCK_LABELS.out}
      </StatusBadge>
    );
  }
  if (level === "low") {
    return (
      <StatusBadge tone="warning" icon={TriangleAlert}>
        {STOCK_LABELS.low}
      </StatusBadge>
    );
  }
  return (
    <StatusBadge tone="success" icon={CheckCircle2}>
      {STOCK_LABELS.in}
    </StatusBadge>
  );
}

/** Pickup / delivery / browse-only badges for a shop. */
export function FulfilmentBadges({
  acceptsOrders,
  offersDelivery,
}: {
  acceptsOrders: boolean;
  offersDelivery: boolean;
}) {
  if (!acceptsOrders) {
    return (
      <StatusBadge tone="neutral" icon={Eye}>
        Browse only
      </StatusBadge>
    );
  }
  return (
    <span className="flex flex-wrap gap-1.5">
      <StatusBadge tone="info" icon={Store}>
        Pickup
      </StatusBadge>
      {offersDelivery ? (
        <StatusBadge tone="success" icon={Bike}>
          Delivery
        </StatusBadge>
      ) : null}
    </span>
  );
}

export function PlaceLine({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
      <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span className="min-w-0">{children}</span>
    </p>
  );
}
