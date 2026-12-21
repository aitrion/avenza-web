import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import { shopScopeKey } from "@/features/shops/keys";

import * as api from "./api";
import { reportParams, type ReportKind, type ReportQuery } from "./schemas";

/** Refetched after bill and khata writes (see billing and khata hooks). */
export const reportKeys = {
  all: (shopId: string) => [...shopScopeKey(shopId), "reports"] as const,
  /** Keyed by what is sent, so khata (which ignores the range) is not refetched per range. */
  report: (shopId: string, kind: ReportKind, query: ReportQuery) =>
    [...reportKeys.all(shopId), kind, reportParams(kind, query)] as const,
};

export const reportQueries = {
  report: <K extends ReportKind>(shopId: string, kind: K, query: ReportQuery) =>
    queryOptions({
      queryKey: reportKeys.report(shopId, kind, query),
      queryFn: ({ signal }) => api.getReport(shopId, kind, query, signal),
      placeholderData: keepPreviousData,
    }),
};
