"use client";

import { BarChart3, Download, Loader2 } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { LoadingState, PermissionDeniedState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { hasPermission, PERMISSIONS } from "@/features/auth/permissions";
import { useActiveMembership } from "@/hooks/use-active-membership";
import { useListParams } from "@/hooks/use-list-params";
import { isIsoDate } from "@/lib/format/date";

import { useReportDownload } from "../hooks";
import {
  DEFAULT_REPORT_RANGE,
  REPORT_RANGE_PRESETS,
  reportRange,
  validateRange,
  type DateRange,
  type ReportRangePreset,
} from "../range";
import {
  ignoresRange,
  REPORT_KINDS,
  REPORT_LABELS,
  SALES_GROUPS,
  type ReportKind,
  type ReportQuery,
  type SalesGroup,
} from "../schemas";
import { RangePicker } from "./range-picker";
import {
  EmployeesReportPanel,
  InventoryReportPanel,
  KhataReportPanel,
  PaymentsReportPanel,
  ProductsReportPanel,
  SalesReportPanel,
  TaxReportPanel,
} from "./report-panels";

const KHATA_NOTE =
  "The khata report shows balances as of now, so the date range doesn't apply to it.";

/**
 * /business/[shopId]/reports (report.view, owner only). The tab, date range
 * and sales grouping live in the URL (`?tab&range&from&to&groupBy`), so a
 * report can be bookmarked and shared. Only the open tab's report is fetched.
 */
export function ReportsView({ shopId }: { shopId: string }) {
  const { membership, memberships } = useActiveMembership();
  const { params, setParams } = useListParams(
    {
      tab: "sales" as ReportKind,
      range: DEFAULT_REPORT_RANGE as ReportRangePreset,
      from: "",
      to: "",
      groupBy: "day" as SalesGroup,
    },
    { tab: REPORT_KINDS, range: REPORT_RANGE_PRESETS, groupBy: SALES_GROUPS },
  );
  const download = useReportDownload(shopId);

  if (memberships === undefined) return <LoadingState label="Loading shop…" rows={6} />;
  if (!membership || !hasPermission(membership, PERMISSIONS.reportView)) {
    return (
      <PermissionDeniedState
        title="Reports are for the shop owner"
        description="Ask the shop owner if you need sales or stock figures."
        action={
          <Button asChild variant="outline">
            <Link href={`/business/${shopId}` as Route}>Back to the dashboard</Link>
          </Button>
        }
      />
    );
  }

  const range = reportRange(params.range, { from: params.from, to: params.to });
  const errors = validateRange(range);
  const query: ReportQuery = { ...range, groupBy: params.groupBy };
  const kind = params.tab;
  const blocked = errors !== null && !ignoresRange(kind);

  const onPresetChange = (preset: ReportRangePreset) => {
    if (preset === "custom") {
      // Start the custom range from what was on screen, so it is valid at once.
      const start = errors ? reportRange(DEFAULT_REPORT_RANGE) : range;
      setParams({ range: preset, from: start.from, to: start.to });
    } else {
      setParams({ range: preset, from: "", to: "" });
    }
  };
  const onCustomChange = (patch: Partial<DateRange>) =>
    setParams({
      ...(patch.from !== undefined ? { from: isIsoDate(patch.from) ? patch.from : "" } : {}),
      ...(patch.to !== undefined ? { to: isIsoDate(patch.to) ? patch.to : "" } : {}),
    });

  const panel = (tab: ReportKind) => {
    if (blocked) {
      return (
        <p
          role="status"
          className="rounded-2xl border border-dashed border-slate-200 bg-card px-6 py-10 text-center text-sm text-muted-foreground"
        >
          Pick a valid date range to see this report.
        </p>
      );
    }
    switch (tab) {
      case "sales":
        return (
          <SalesReportPanel
            shopId={shopId}
            query={query}
            onGroupByChange={(groupBy) => setParams({ groupBy })}
          />
        );
      case "products":
        return <ProductsReportPanel shopId={shopId} query={query} />;
      case "employees":
        return <EmployeesReportPanel shopId={shopId} query={query} />;
      case "payments":
        return <PaymentsReportPanel shopId={shopId} query={query} />;
      case "tax":
        return <TaxReportPanel shopId={shopId} query={query} />;
      case "inventory":
        return <InventoryReportPanel shopId={shopId} query={query} />;
      case "khata":
        return <KhataReportPanel shopId={shopId} query={query} />;
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        icon={BarChart3}
        title="Reports"
        description="Sales, products, staff, payments, GST, stock and khata. Completed bills only, by bill date in India time."
        actions={
          <Button
            variant="outline"
            disabled={blocked || download.isPending}
            onClick={() => download.mutate({ kind, query })}
          >
            {download.isPending ? (
              <Loader2 aria-hidden="true" className="animate-spin" />
            ) : (
              <Download aria-hidden="true" />
            )}
            {download.isPending ? "Preparing CSV…" : "Download CSV"}
            <span className="sr-only"> for the {REPORT_LABELS[kind]} report</span>
          </Button>
        }
      />

      <div className="card-surface p-3 sm:p-4">
        <RangePicker
          preset={params.range}
          range={range}
          errors={errors}
          onPresetChange={onPresetChange}
          onCustomChange={onCustomChange}
          note={ignoresRange(kind) ? KHATA_NOTE : undefined}
        />
      </div>

      <Tabs
        value={kind}
        onValueChange={(value) => setParams({ tab: value as ReportKind })}
        className="gap-5"
      >
        <TabsList
          aria-label="Reports"
          className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-2xl bg-card p-1 shadow-sm ring-1 ring-slate-200/80 sm:w-fit"
        >
          {REPORT_KINDS.map((value) => (
            <TabsTrigger
              key={value}
              value={value}
              className="min-h-10 flex-none rounded-xl px-3.5 font-semibold text-slate-600 data-[state=active]:bg-linear-to-br data-[state=active]:from-primary data-[state=active]:to-primary-dark data-[state=active]:text-white data-[state=active]:shadow-brand"
            >
              {REPORT_LABELS[value]}
            </TabsTrigger>
          ))}
        </TabsList>
        {REPORT_KINDS.map((value) => (
          <TabsContent key={value} value={value}>
            {value === kind ? panel(value) : null}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
