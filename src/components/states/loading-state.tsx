import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface LoadingStateProps {
  /** Announced to screen readers. */
  label?: string;
  /** Number of skeleton rows to show. */
  rows?: number;
  className?: string;
}

/** Placeholder while data loads. Announces itself politely to assistive technology. */
export function LoadingState({ label = "Loading…", rows = 3, className }: LoadingStateProps) {
  return (
    <div role="status" aria-live="polite" className={cn("flex flex-col gap-3 py-2", className)}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton
          key={index}
          aria-hidden="true"
          className={cn("h-4", index === rows - 1 ? "w-2/3" : "w-full")}
        />
      ))}
    </div>
  );
}
