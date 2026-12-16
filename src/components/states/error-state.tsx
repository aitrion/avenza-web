import { AlertTriangle, RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ErrorStateProps {
  title?: string;
  /** User-safe message (ApiError messages are safe to show). */
  message?: string;
  /** Shown as a reference support staff can search the logs for. */
  requestId?: string | undefined;
  onRetry?: () => void;
  isRetrying?: boolean;
  className?: string;
}

/** A failed load or action, with the request reference and an optional retry. */
export function ErrorState({
  title = "Something went wrong",
  message = "Please try again.",
  requestId,
  onRetry,
  isRetrying = false,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-start gap-3 rounded-lg border border-destructive/40 bg-card p-4",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-destructive" />
        <div className="flex flex-col gap-1">
          <p className="font-semibold text-navy">{title}</p>
          <p className="text-sm">{message}</p>
          {requestId ? (
            <p className="text-xs text-muted-foreground">
              Reference: <span className="font-mono break-all">{requestId}</span>
            </p>
          ) : null}
        </div>
      </div>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry} disabled={isRetrying}>
          <RotateCw aria-hidden="true" className={cn(isRetrying && "animate-spin")} />
          {isRetrying ? "Retrying…" : "Try again"}
        </Button>
      ) : null}
    </div>
  );
}
