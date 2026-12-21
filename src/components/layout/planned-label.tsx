import { cn } from "@/lib/utils";

/** The visible "Soon" marker on nav items and tiles for sections that are not built yet. */
export function PlannedLabel({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "rounded-full bg-slate-100 px-1.5 text-[10px] leading-4 font-semibold tracking-wide text-slate-700 uppercase",
        className,
      )}
    >
      Soon
    </span>
  );
}
