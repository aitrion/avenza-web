import { cn } from "@/lib/utils";

interface BrandWordmarkProps {
  /** Area name shown after the wordmark, e.g. "Business". */
  area?: string;
  /** Light text for the navy sidebar. */
  inverse?: boolean;
  className?: string;
}

export function BrandWordmark({ area, inverse = false, className }: BrandWordmarkProps) {
  return (
    <span className={cn("inline-flex items-baseline gap-2 whitespace-nowrap", className)}>
      <span
        className={cn(
          "text-lg font-bold tracking-[0.18em]",
          inverse ? "text-sidebar-foreground" : "text-navy",
        )}
      >
        AVENZA
      </span>
      {area ? (
        <span
          className={cn(
            "text-sm font-medium",
            inverse ? "text-sidebar-foreground/80" : "text-muted-foreground",
          )}
        >
          {area}
        </span>
      ) : null}
    </span>
  );
}
