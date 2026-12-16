import { apiRequest } from "@/lib/api";

import { healthReportSchema, type HealthReport } from "./schemas";

/**
 * GET /api/v1/health (readiness). The backend answers 503 with a normal
 * `{ data }` report, not an error envelope, when a dependency is down, so 503
 * is accepted as a successful read of a degraded report.
 */
export async function getHealth(signal?: AbortSignal): Promise<HealthReport> {
  const response = await apiRequest("/health", healthReportSchema, {
    signal,
    acceptStatuses: [503],
    timeoutMs: 10_000,
  });
  return response.data;
}
