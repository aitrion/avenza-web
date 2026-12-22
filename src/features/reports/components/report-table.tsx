import type { ReactNode } from "react";

import { CardDetail, DesktopTable, MobileCard, MobileList } from "@/components/data/mobile-list";
import { cn } from "@/lib/utils";

export interface ReportColumn<Row> {
  key: string;
  header: string;
  /** Right-aligned, tabular figures. */
  numeric?: boolean;
  cell: (row: Row) => ReactNode;
  /** The footer (totals) cell; server totals only. */
  total?: ReactNode;
  /** The row header: first column on desktop, card title on phones. */
  primary?: boolean;
}

interface ReportTableProps<Row> {
  /** Names the table for screen readers, e.g. "Sales by day". */
  caption: string;
  columns: readonly ReportColumn<Row>[];
  rows: readonly Row[];
  rowKey: (row: Row) => string;
  /** Label of the totals row; omit to show no totals row. */
  totalsLabel?: string;
}

/**
 * A report table on desktop (caption, column headers, row headers, a totals
 * footer) and one card per row on phones, never a shrunken table.
 */
export function ReportTable<Row>({
  caption,
  columns,
  rows,
  rowKey,
  totalsLabel,
}: ReportTableProps<Row>) {
  const primary = columns.find((column) => column.primary) ?? columns[0];
  const others = columns.filter((column) => column !== primary);
  const hasTotals = totalsLabel !== undefined;

  return (
    <>
      <MobileList label={caption}>
        {rows.map((row) => (
          <MobileCard key={rowKey(row)} title={primary?.cell(row)}>
            {others.map((column) => (
              <CardDetail key={column.key} label={column.header}>
                {column.cell(row)}
              </CardDetail>
            ))}
          </MobileCard>
        ))}
        {hasTotals ? (
          <MobileCard title={totalsLabel}>
            {others
              .filter((column) => column.total !== undefined)
              .map((column) => (
                <CardDetail key={column.key} label={column.header}>
                  {column.total}
                </CardDetail>
              ))}
          </MobileCard>
        ) : null}
      </MobileList>
      <DesktopTable>
        <table>
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={column.numeric ? "!text-right" : undefined}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={rowKey(row)}>
                {columns.map((column) =>
                  column === primary ? (
                    <th
                      key={column.key}
                      scope="row"
                      className="!bg-transparent px-4 py-3 text-left !text-sm !font-normal !tracking-normal !text-foreground !normal-case"
                    >
                      {column.cell(row)}
                    </th>
                  ) : (
                    <td
                      key={column.key}
                      className={cn(column.numeric && "text-right tabular-nums")}
                    >
                      {column.cell(row)}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
          {hasTotals ? (
            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50 font-semibold">
                {columns.map((column) =>
                  column === primary ? (
                    <th key={column.key} scope="row" className="px-4 py-3 text-left">
                      {totalsLabel}
                    </th>
                  ) : (
                    <td
                      key={column.key}
                      className={cn("px-4 py-3", column.numeric && "text-right tabular-nums")}
                    >
                      {column.total ?? null}
                    </td>
                  ),
                )}
              </tr>
            </tfoot>
          ) : null}
        </table>
      </DesktopTable>
    </>
  );
}
