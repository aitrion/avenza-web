import { History } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { Avatar } from "@/components/data/avatar";
import { formatDateTime, formatRelativeTime } from "@/lib/format/date";

import type { AuditEntry } from "../schemas";

/** Audit entries as a timeline-style list (dashboard card and audit log page). */
export function ActivityList({ entries, now }: { entries: readonly AuditEntry[]; now?: Date }) {
  return (
    <ul className="divide-y divide-slate-100">
      {entries.map((entry) => (
        <li key={entry.id} className="flex items-start gap-3 px-4 py-3 sm:px-6">
          {entry.actorName ? (
            <Avatar name={entry.actorName} size="sm" />
          ) : (
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600"
            >
              <History className="size-4" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm text-foreground">{entry.summary}</p>
            <p className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-muted-foreground">
              <span>{entry.actorName ?? "System"}</span>
              {entry.shopId && entry.shopName ? (
                <>
                  <span aria-hidden="true">·</span>
                  <Link
                    href={`/platform-admin/shops/${entry.shopId}` as Route}
                    className="font-medium text-primary-dark hover:underline"
                  >
                    {entry.shopName}
                  </Link>
                </>
              ) : null}
              <span aria-hidden="true">·</span>
              <time dateTime={entry.createdAt} title={formatDateTime(entry.createdAt)}>
                {formatRelativeTime(entry.createdAt, now)}
              </time>
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
