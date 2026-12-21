import { apiRequest, apiRequestFile, type ApiFile } from "@/lib/api";

import {
  REPORT_SCHEMAS,
  reportParams,
  type ReportData,
  type ReportKind,
  type ReportQuery,
} from "./schemas";

function reportPath(shopId: string, kind: ReportKind): string {
  return `/shops/${encodeURIComponent(shopId)}/reports/${kind}`;
}

/** A report as JSON (report.view). */
export async function getReport<K extends ReportKind>(
  shopId: string,
  kind: K,
  query: ReportQuery,
  signal?: AbortSignal,
): Promise<ReportData<K>> {
  const schema = REPORT_SCHEMAS[kind];
  const response = await apiRequest(reportPath(shopId, kind), schema, {
    signal,
    query: reportParams(kind, query),
  });
  return response.data as ReportData<K>;
}

/**
 * The same report as CSV (`?format=csv`), fetched through the authenticated
 * client (Bearer header, refresh on 401) and never parsed: the caller saves
 * the blob under the server's filename.
 */
export function downloadReportCsv(
  shopId: string,
  kind: ReportKind,
  query: ReportQuery,
): Promise<ApiFile> {
  return apiRequestFile(reportPath(shopId, kind), {
    query: { ...reportParams(kind, query), format: "csv" },
    accept: "text/csv, application/json;q=0.9",
    timeoutMs: 60_000,
  });
}
