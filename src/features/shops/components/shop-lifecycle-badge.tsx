import { CalendarClock, CalendarX2, Clock, PauseCircle } from "lucide-react";

import { StatusBadge } from "@/components/data/status-badge";

import { lifecycleLabel, type ShopLifecycle } from "../status";

/** Shop status as icon + text: Active, Suspended, Expired, Expires in N days, Starts in N days. */
export function ShopLifecycleBadge({ lifecycle }: { lifecycle: ShopLifecycle }) {
  const label = lifecycleLabel(lifecycle);
  switch (lifecycle.kind) {
    case "suspended":
      return (
        <StatusBadge tone="danger" icon={PauseCircle}>
          {label}
        </StatusBadge>
      );
    case "expired":
      return (
        <StatusBadge tone="warning" icon={CalendarX2}>
          {label}
        </StatusBadge>
      );
    case "expiring":
      return (
        <StatusBadge tone="warning" icon={CalendarClock}>
          {label}
        </StatusBadge>
      );
    case "upcoming":
      return (
        <StatusBadge tone="pending" icon={Clock}>
          {label}
        </StatusBadge>
      );
    case "active":
      return <StatusBadge tone="success">{label}</StatusBadge>;
  }
}
