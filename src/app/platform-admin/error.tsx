"use client";

import { ErrorState } from "@/components/states";

export default function PlatformAdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      title="This page couldn't load"
      message="Please try again."
      requestId={error.digest}
      onRetry={reset}
    />
  );
}
