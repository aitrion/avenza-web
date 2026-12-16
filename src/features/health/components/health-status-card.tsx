"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, CircleAlert, RotateCw, XCircle, type LucideIcon } from "lucide-react";

import { LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { isApiError } from "@/lib/api";
import { cn } from "@/lib/utils";

import { healthQueries } from "../queries";
import type { HealthReport } from "../schemas";

type Overall = "operational" | "degraded" | "unreachable";

const OVERALL: Record<Overall, { label: string; icon: LucideIcon; className: string }> = {
  operational: { label: "Operational", icon: CheckCircle2, className: "text-success" },
  degraded: { label: "Degraded", icon: CircleAlert, className: "text-warning" },
  unreachable: { label: "Unreachable", icon: XCircle, className: "text-destructive" },
};

/**
 * Calls GET /api/v1/health through the API client and the Next.js proxy, and
 * shows the result as icon plus text (never colour alone). Polls every 30 seconds.
 */
export function HealthStatusCard() {
  const query = useQuery(healthQueries.readiness());

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>
          <h2 className="text-lg">AVENZA API</h2>
        </CardTitle>
        <CardDescription>
          Readiness of the API and its database, checked every 30 seconds.
        </CardDescription>
      </CardHeader>
      <CardContent aria-live="polite">
        {query.isPending ? (
          <LoadingState label="Checking API status…" rows={2} />
        ) : query.isError ? (
          <Unreachable error={query.error} />
        ) : (
          <Report report={query.data} />
        )}
      </CardContent>
      <CardFooter className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {query.dataUpdatedAt || query.errorUpdatedAt
            ? `Last checked ${new Date(Math.max(query.dataUpdatedAt, query.errorUpdatedAt)).toLocaleTimeString("en-IN")}`
            : "Not checked yet"}
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void query.refetch()}
          disabled={query.isFetching}
        >
          <RotateCw aria-hidden="true" className={cn(query.isFetching && "animate-spin")} />
          {query.isFetching ? "Checking…" : "Check again"}
        </Button>
      </CardFooter>
    </Card>
  );
}

function StatusLine({ overall }: { overall: Overall }) {
  const { label, icon: Icon, className } = OVERALL[overall];
  return (
    <p className={cn("flex items-center gap-2 text-base font-semibold", className)}>
      <Icon aria-hidden="true" className="size-5" />
      <span>{label}</span>
    </p>
  );
}

function Report({ report }: { report: HealthReport }) {
  const overall: Overall = report.status === "ok" ? "operational" : "degraded";
  const checks = Object.entries(report.checks);
  return (
    <div className="flex flex-col gap-4">
      <StatusLine overall={overall} />
      {overall === "degraded" ? (
        <p className="text-sm">The API is running, but a dependency it needs is down.</p>
      ) : null}
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
        <dt className="text-muted-foreground">Version</dt>
        <dd className="font-mono">{report.version}</dd>
        <dt className="text-muted-foreground">Uptime</dt>
        <dd>{formatUptime(report.uptimeSeconds)}</dd>
      </dl>
      {checks.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold">Dependencies</h3>
          <ul className="divide-y rounded-md border text-sm">
            {checks.map(([name, check]) => (
              <li key={name} className="flex items-center justify-between gap-3 px-3 py-2">
                <span className="capitalize">{name}</span>
                <span
                  className={cn(
                    "flex items-center gap-1.5 font-medium",
                    check.status === "up" ? "text-success" : "text-destructive",
                  )}
                >
                  {check.status === "up" ? (
                    <CheckCircle2 aria-hidden="true" className="size-4" />
                  ) : (
                    <XCircle aria-hidden="true" className="size-4" />
                  )}
                  {check.status === "up" ? "Up" : "Down"}
                  <span className="font-normal text-muted-foreground">({check.latencyMs} ms)</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function Unreachable({ error }: { error: Error }) {
  return (
    <div className="flex flex-col gap-2">
      <StatusLine overall="unreachable" />
      <p className="text-sm">{isApiError(error) ? error.message : "The status check failed."}</p>
      {isApiError(error) && error.requestId ? (
        <p className="text-xs text-muted-foreground">
          Reference: <span className="font-mono break-all">{error.requestId}</span>
        </p>
      ) : null}
    </div>
  );
}

export function formatUptime(totalSeconds: number): string {
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}
