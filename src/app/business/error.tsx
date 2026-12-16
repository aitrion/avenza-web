"use client";

import { ErrorState } from "@/components/states";

export default function BusinessError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      title="This page couldn't load"
      message="Please try again. Your other work is not affected."
      requestId={error.digest}
      onRetry={reset}
    />
  );
}
