import { z } from "zod";

/** HealthReport and DependencyCheck from avenza-backend api/openapi.yaml. */
export const dependencyCheckSchema = z.object({
  status: z.enum(["up", "down"]),
  latencyMs: z.number().int(),
});
export type DependencyCheck = z.infer<typeof dependencyCheckSchema>;

export const healthReportSchema = z.object({
  status: z.enum(["ok", "unavailable"]),
  version: z.string(),
  uptimeSeconds: z.number().int(),
  checks: z.record(z.string(), dependencyCheckSchema),
});
export type HealthReport = z.infer<typeof healthReportSchema>;
