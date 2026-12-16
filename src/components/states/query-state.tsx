"use client";

import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { isApiError } from "@/lib/api";

import { EmptyState } from "./empty-state";
import { ErrorState } from "./error-state";
import { LoadingState } from "./loading-state";
import { PermissionDeniedState } from "./permission-denied-state";

interface QueryStateProps<TData> {
  query: UseQueryResult<TData>;
  children: (data: TData) => ReactNode;
  /** Return true to show the empty state instead of `children`. */
  isEmpty?: (data: TData) => boolean;
  empty?: ReactNode;
  loading?: ReactNode;
  errorTitle?: string;
}

/**
 * Maps a query to the shared loading, error, permission-denied and empty states,
 * so every data view handles all of them the same way.
 */
export function QueryState<TData>({
  query,
  children,
  isEmpty,
  empty,
  loading,
  errorTitle,
}: QueryStateProps<TData>) {
  if (query.isPending) {
    return loading ?? <LoadingState />;
  }

  if (query.isError) {
    const { error } = query;
    if (isApiError(error) && error.code === "forbidden") {
      return <PermissionDeniedState />;
    }
    return (
      <ErrorState
        title={errorTitle}
        message={isApiError(error) ? error.message : undefined}
        requestId={isApiError(error) ? error.requestId : undefined}
        onRetry={() => void query.refetch()}
        isRetrying={query.isFetching}
      />
    );
  }

  if (isEmpty?.(query.data)) {
    return empty ?? <EmptyState title="Nothing here yet" />;
  }

  return children(query.data);
}
