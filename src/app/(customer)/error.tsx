"use client";

import { ErrorState } from "@/components/states";

export default function CustomerError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-wrap container-px py-12">
      <ErrorState
        className="mx-auto max-w-xl"
        title="This page couldn't load"
        message="Please try again."
        requestId={error.digest}
        onRetry={reset}
      />
    </div>
  );
}
