"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useId } from "react";

import type { PageMeta } from "@/lib/api";
import { cn } from "@/lib/utils";

/** Page sizes offered by list screens (jai-mata-di PageSizeSelector). The API caps pageSize at 100. */
export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;
export const DEFAULT_PAGE_SIZE = 20;

/**
 * A small page window like [1, "…", 4, 5, 6, "…", 20] (jai-mata-di Pagination).
 * Exported for tests.
 */
export function pageWindow(current: number, total: number): (number | "gap")[] {
  if (total <= 1) return [1];
  const size = 5;
  const start = Math.max(1, Math.min(current - 2, total - size + 1));
  const end = Math.min(total, start + size - 1);
  const pages: (number | "gap")[] = [];
  if (start > 1) {
    pages.push(1);
    if (start > 2) pages.push("gap");
  }
  for (let page = start; page <= end; page++) pages.push(page);
  if (end < total) {
    if (end < total - 1) pages.push("gap");
    pages.push(total);
  }
  return pages;
}

const pageButton =
  "inline-flex size-10 items-center justify-center rounded-xl text-sm font-semibold tabular-nums transition disabled:pointer-events-none disabled:opacity-50";

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  /** Names the navigation landmark, e.g. "Shops pages". */
  label?: string;
  className?: string;
}

/** Numbered pager with previous/next. Renders nothing for a single page. */
export function Pagination({
  page,
  totalPages,
  onPageChange,
  label = "Pagination",
  className,
}: PaginationProps) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label={label} className={cn("flex items-center justify-center gap-1.5", className)}>
      <button
        type="button"
        className={cn(pageButton, "border border-slate-200 bg-card hover:bg-surface-2")}
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        aria-label="Previous page"
      >
        <ChevronLeft aria-hidden="true" className="size-4" />
      </button>
      <ul className="flex items-center gap-1.5">
        {pageWindow(page, totalPages).map((entry, index) =>
          entry === "gap" ? (
            <li key={`gap-${index}`} aria-hidden="true" className="px-1 text-muted-foreground">
              …
            </li>
          ) : (
            <li key={entry} className={cn(entry !== page && "hidden sm:block")}>
              <button
                type="button"
                className={cn(
                  pageButton,
                  entry === page
                    ? "bg-primary text-white shadow-brand"
                    : "border border-slate-200 bg-card text-foreground hover:bg-surface-2",
                )}
                aria-current={entry === page ? "page" : undefined}
                aria-label={`Page ${entry}`}
                onClick={() => onPageChange(entry)}
              >
                {entry}
              </button>
            </li>
          ),
        )}
      </ul>
      <span className="px-2 text-sm text-muted-foreground sm:hidden">of {totalPages}</span>
      <button
        type="button"
        className={cn(pageButton, "border border-slate-200 bg-card hover:bg-surface-2")}
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        aria-label="Next page"
      >
        <ChevronRight aria-hidden="true" className="size-4" />
      </button>
    </nav>
  );
}

/** "Showing 21–40 of 312 shops" (jai-mata-di PaginationInfo). */
export function PaginationInfo({ meta, itemLabel }: { meta: PageMeta; itemLabel: string }) {
  if (meta.totalItems === 0) {
    return <p className="text-sm text-muted-foreground">No {itemLabel}</p>;
  }
  const start = (meta.page - 1) * meta.pageSize + 1;
  const end = Math.min(meta.page * meta.pageSize, meta.totalItems);
  return (
    <p className="text-sm text-muted-foreground" aria-live="polite">
      Showing <span className="font-semibold text-foreground tabular-nums">{start}</span>–
      <span className="font-semibold text-foreground tabular-nums">{end}</span> of{" "}
      <span className="font-semibold text-foreground tabular-nums">{meta.totalItems}</span>{" "}
      {itemLabel}
    </p>
  );
}

/** Items-per-page select (jai-mata-di PageSizeSelector). */
export function PageSizeSelector({
  value,
  onChange,
  options = PAGE_SIZE_OPTIONS,
}: {
  value: number;
  onChange: (pageSize: number) => void;
  options?: readonly number[];
}) {
  const id = useId();
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-sm text-muted-foreground">
        Per page
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-10 rounded-xl border border-input bg-card px-3 text-sm text-foreground focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 focus-visible:outline-none"
      >
        {options.map((size) => (
          <option key={size} value={size}>
            {size}
          </option>
        ))}
      </select>
    </div>
  );
}

/** The info line and page-size select above a list. */
export function ListMetaBar({
  meta,
  itemLabel,
  onPageSizeChange,
}: {
  meta: PageMeta;
  itemLabel: string;
  onPageSizeChange: (pageSize: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <PaginationInfo meta={meta} itemLabel={itemLabel} />
      <PageSizeSelector value={meta.pageSize} onChange={onPageSizeChange} />
    </div>
  );
}
