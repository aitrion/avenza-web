"use client";

import { useQuery } from "@tanstack/react-query";
import { History } from "lucide-react";

import { ListMetaBar, Pagination } from "@/components/data/pagination";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState, LoadingState, QueryState } from "@/components/states";
import { useListParams } from "@/hooks/use-list-params";

import { adminQueries } from "../queries";
import { ActivityList } from "./activity-list";

/** /platform-admin/audit-log: every audited write, newest first. */
export function AuditLog() {
  const { params, setParams } = useListParams({});
  const logs = useQuery(adminQueries.auditLogs({ page: params.page, pageSize: params.pageSize }));

  return (
    <div className="space-y-5">
      <PageHeader
        icon={History}
        title="Audit log"
        description="Who changed what, and when. Every admin and shop write is recorded."
      />
      <QueryState
        query={logs}
        errorTitle="We couldn't load the audit log"
        loading={<LoadingState label="Loading activity…" rows={8} />}
        isEmpty={(page) => page.data.length === 0}
        empty={<EmptyState icon={History} title="No activity yet" />}
      >
        {(page) => (
          <div className="space-y-4" aria-busy={logs.isPlaceholderData || undefined}>
            <ListMetaBar
              meta={page.meta}
              itemLabel="entries"
              onPageSizeChange={(pageSize) => setParams({ pageSize })}
            />
            <section aria-label="Audit entries" className="overflow-hidden card-surface py-1">
              <ActivityList entries={page.data} />
            </section>
            <Pagination
              label="Audit log pages"
              page={page.meta.page}
              totalPages={page.meta.totalPages}
              onPageChange={(next) => setParams({ page: next })}
            />
          </div>
        )}
      </QueryState>
    </div>
  );
}
