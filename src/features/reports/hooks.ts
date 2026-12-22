"use client";

import { useMutation } from "@tanstack/react-query";

import { useToast } from "@/components/feedback/toast";
import { describeApiError } from "@/lib/api";
import { saveBlob } from "@/lib/files/save-blob";
import { todayIsoDate } from "@/lib/format/date";

import * as api from "./api";
import { fallbackCsvName, REPORT_LABELS, type ReportKind, type ReportQuery } from "./schemas";

/**
 * Downloads a report as CSV through the authenticated API client and saves it
 * under the server's Content-Disposition filename (or the contract's name if
 * none came). Failures and success are announced with a toast.
 */
export function useReportDownload(shopId: string) {
  const { notify } = useToast();
  return useMutation({
    mutationFn: async ({ kind, query }: { kind: ReportKind; query: ReportQuery }) => {
      const file = await api.downloadReportCsv(shopId, kind, query);
      const filename = file.filename ?? fallbackCsvName(kind, query, todayIsoDate());
      saveBlob(file.blob, filename);
      return { kind, filename };
    },
    onSuccess: ({ kind, filename }) =>
      notify(`${REPORT_LABELS[kind]} report downloaded as ${filename}.`, { tone: "success" }),
    onError: (error) =>
      notify(
        describeApiError(error, { forbidden: "You don't have access to download reports." })
          .message,
        { tone: "error", durationMs: 7_000 },
      ),
  });
}
