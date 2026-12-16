import { cn } from "@/lib/utils";

/** The visible "Planned" marker on nav items for sections that are not built yet. */
export function PlannedLabel({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "rounded-sm border border-current/30 px-1 text-[0.625rem] leading-4 font-medium tracking-wide uppercase",
        className,
      )}
    >
      Planned
    </span>
  );
}
