"use client";

import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import {
  BadgePercent,
  BookOpenCheck,
  Boxes,
  CheckCircle2,
  HandCoins,
  IndianRupee,
  PackageX,
  ReceiptText,
  TriangleAlert,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { BarChart, type BarPoint } from "@/components/charts/bar-chart";
import { CardTitle, DashCard, KpiTile, type Tone } from "@/components/dashboard";
import { FilterTabs } from "@/components/data/filter-tabs";
import { StatusBadge } from "@/components/data/status-badge";
import { EmptyState, LoadingState, QueryState } from "@/components/states";
import { customerKhataHref } from "@/features/billing/links";
import { paymentMethodLabel } from "@/features/billing/schemas";
import { formatPhone } from "@/features/customers/schemas";
import { formatBps } from "@/lib/constants/gst";
import {
  formatIsoDate,
  formatIsoDateWith,
  formatIsoMonth,
  formatShortDate,
  todayIsoDate,
} from "@/lib/format/date";
import { formatPaise } from "@/lib/format/money";

import { reportQueries } from "../queries";
import type {
  EmployeesRow,
  InventoryRow,
  KhataRow,
  ProductsRow,
  ReportData,
  ReportKind,
  ReportQuery,
  SalesGroup,
  SalesRow,
  TaxRow,
} from "../schemas";
import { ReportTable, type ReportColumn } from "./report-table";

/* -------------------------------------------------------------------------- */
/* Shared pieces                                                              */
/* -------------------------------------------------------------------------- */

/** Money that may be withheld (no cost access): "—" for null. */
export function moneyOrDash(paise: number | null): string {
  return paise === null ? "—" : formatPaise(paise);
}

function units(value: number): string {
  return value.toLocaleString("en-IN");
}

function useReport<K extends ReportKind>(shopId: string, kind: K, query: ReportQuery) {
  return useQuery(reportQueries.report(shopId, kind, query)) as UseQueryResult<ReportData<K>>;
}

interface Tile {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  tone: Tone;
  sub?: ReactNode;
}

function Totals({ label, tiles }: { label: string; tiles: Tile[] }) {
  return (
    <section aria-label={label} className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
      {tiles.map((tile) => (
        <KpiTile key={tile.label} {...tile} />
      ))}
    </section>
  );
}

/** The data area of a report: shared loading, error, permission and empty states. */
function ReportState<T>({
  query,
  title,
  children,
  isEmpty,
  empty,
}: {
  query: UseQueryResult<T>;
  title: string;
  children: (data: T) => ReactNode;
  isEmpty?: (data: T) => boolean;
  empty?: ReactNode;
}) {
  return (
    <QueryState
      query={query}
      errorTitle={`We couldn't load the ${title} report`}
      loading={<LoadingState label={`Loading the ${title} report…`} rows={6} />}
      isEmpty={isEmpty}
      empty={empty}
    >
      {(data) => (
        <div
          className="space-y-4 sm:space-y-5"
          style={{ opacity: query.isPlaceholderData ? 0.6 : 1 }}
          aria-busy={query.isPlaceholderData || undefined}
        >
          {children(data)}
        </div>
      )}
    </QueryState>
  );
}

function productCell(row: { name: string; sku: string; categoryName: string | null }) {
  return (
    <>
      <span className="block font-semibold text-foreground">{row.name}</span>
      <span className="block text-xs text-muted-foreground">
        {row.sku}
        {row.categoryName ? ` · ${row.categoryName}` : ""}
      </span>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Sales                                                                      */
/* -------------------------------------------------------------------------- */

function periodLabel(period: string, groupBy: SalesGroup): string {
  return groupBy === "month"
    ? formatIsoMonth(period, { long: true })
    : formatIsoDateWith(period, {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}

export function salesPoints(
  rows: readonly SalesRow[],
  groupBy: SalesGroup,
  today = todayIsoDate(),
): BarPoint[] {
  const current = groupBy === "month" ? today.slice(0, 7) : today;
  return rows.map((row) => ({
    key: row.period,
    value: row.netPaise,
    label: periodLabel(row.period, groupBy),
    tick:
      groupBy === "month"
        ? formatIsoMonth(row.period)
        : formatIsoDateWith(row.period, { day: "numeric", month: "short" }),
    detail: `${units(row.billCount)} bill${row.billCount === 1 ? "" : "s"}`,
    highlight: row.period === current,
  }));
}

export function SalesReportPanel({
  shopId,
  query,
  onGroupByChange,
}: {
  shopId: string;
  query: ReportQuery;
  onGroupByChange: (groupBy: SalesGroup) => void;
}) {
  const groupBy = query.groupBy ?? "day";
  const report = useReport(shopId, "sales", { ...query, groupBy });
  const columns: ReportColumn<SalesRow>[] = [
    {
      key: "period",
      header: groupBy === "month" ? "Month" : "Day",
      primary: true,
      cell: (row) => periodLabel(row.period, groupBy),
    },
    {
      key: "bills",
      header: "Bills",
      numeric: true,
      cell: (row) => units(row.billCount),
      total: report.data ? units(report.data.totals.billCount) : null,
    },
    {
      key: "gross",
      header: "Gross",
      numeric: true,
      cell: (row) => formatPaise(row.grossPaise),
      total: report.data ? formatPaise(report.data.totals.grossPaise) : null,
    },
    {
      key: "discount",
      header: "Discount",
      numeric: true,
      cell: (row) => formatPaise(row.discountPaise),
      total: report.data ? formatPaise(report.data.totals.discountPaise) : null,
    },
    {
      key: "tax",
      header: "Tax",
      numeric: true,
      cell: (row) => formatPaise(row.taxPaise),
      total: report.data ? formatPaise(report.data.totals.taxPaise) : null,
    },
    {
      key: "net",
      header: "Net sales",
      numeric: true,
      cell: (row) => <span className="font-semibold">{formatPaise(row.netPaise)}</span>,
      total: report.data ? formatPaise(report.data.totals.netPaise) : null,
    },
    {
      key: "paid",
      header: "Paid",
      numeric: true,
      cell: (row) => formatPaise(row.paidPaise),
      total: report.data ? formatPaise(report.data.totals.paidPaise) : null,
    },
    {
      key: "due",
      header: "Due",
      numeric: true,
      cell: (row) => formatPaise(row.duePaise),
      total: report.data ? formatPaise(report.data.totals.duePaise) : null,
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      <FilterTabs
        label="Group sales by"
        value={groupBy}
        onChange={onGroupByChange}
        tabs={[
          { value: "day", label: "By day" },
          { value: "month", label: "By month" },
        ]}
        className="w-fit"
      />
      <ReportState
        query={report}
        title="sales"
        isEmpty={(data) => data.totals.billCount === 0}
        empty={
          <EmptyState
            icon={ReceiptText}
            title="No sales in this period"
            description="Completed bills dated in the range appear here. Try another range."
          />
        }
      >
        {(data) => (
          <>
            <Totals
              label="Sales totals"
              tiles={[
                {
                  label: "Net sales",
                  value: formatPaise(data.totals.netPaise),
                  icon: IndianRupee,
                  tone: "sky",
                  sub: `${units(data.totals.billCount)} bills`,
                },
                {
                  label: "Discounts",
                  value: formatPaise(data.totals.discountPaise),
                  icon: BadgePercent,
                  tone: "violet",
                  sub: `Gross ${formatPaise(data.totals.grossPaise)}`,
                },
                {
                  label: "Tax",
                  value: formatPaise(data.totals.taxPaise),
                  icon: ReceiptText,
                  tone: "indigo",
                },
                {
                  label: "Due on these bills",
                  value: formatPaise(data.totals.duePaise),
                  icon: Wallet,
                  tone: "rose",
                  sub: `Paid ${formatPaise(data.totals.paidPaise)}`,
                },
              ]}
            />
            <DashCard aria-labelledby="sales-chart-title">
              <CardTitle
                id="sales-chart-title"
                title={groupBy === "month" ? "Net sales by month" : "Net sales by day"}
                hint="Completed bills; the table below lists every value"
              />
              <BarChart
                className="mt-5"
                points={salesPoints(data.rows, groupBy)}
                formatValue={formatPaise}
                title={groupBy === "month" ? "Net sales by month" : "Net sales by day"}
                tableView={false}
              />
            </DashCard>
            <ReportTable
              caption={groupBy === "month" ? "Sales by month" : "Sales by day"}
              columns={columns}
              rows={data.rows}
              rowKey={(row) => row.period}
              totalsLabel="Total"
            />
          </>
        )}
      </ReportState>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Products                                                                   */
/* -------------------------------------------------------------------------- */

export function ProductsReportPanel({ shopId, query }: { shopId: string; query: ReportQuery }) {
  const report = useReport(shopId, "products", query);
  return (
    <ReportState
      query={report}
      title="products"
      isEmpty={(data) => data.rows.length === 0}
      empty={<EmptyState icon={Boxes} title="No products sold in this period" />}
    >
      {(data) => {
        const { totals } = data;
        const columns: ReportColumn<ProductsRow>[] = [
          {
            key: "product",
            header: "Product",
            primary: true,
            cell: (row) => (
              <Link
                href={`/business/${shopId}/products/${row.productId}` as Route}
                className="hover:underline"
              >
                {productCell(row)}
              </Link>
            ),
          },
          {
            key: "qty",
            header: "Quantity",
            numeric: true,
            cell: (row) =>
              `${units(row.quantity)}${row.freeQuantity > 0 ? ` + ${units(row.freeQuantity)} free` : ""}`,
            total: `${units(totals.quantity)}${totals.freeQuantity > 0 ? ` + ${units(totals.freeQuantity)} free` : ""}`,
          },
          {
            key: "sales",
            header: "Sales",
            numeric: true,
            cell: (row) => formatPaise(row.salesPaise),
            total: formatPaise(totals.salesPaise),
          },
          {
            key: "tax",
            header: "Tax",
            numeric: true,
            cell: (row) => formatPaise(row.taxPaise),
            total: formatPaise(totals.taxPaise),
          },
          {
            key: "cost",
            header: "Cost",
            numeric: true,
            cell: (row) => moneyOrDash(row.costPaise),
            total: moneyOrDash(totals.costPaise),
          },
          {
            key: "profit",
            header: "Profit",
            numeric: true,
            cell: (row) => moneyOrDash(row.profitPaise),
            total: moneyOrDash(totals.profitPaise),
          },
        ];
        return (
          <>
            <Totals
              label="Product totals"
              tiles={[
                {
                  label: "Sales",
                  value: formatPaise(totals.salesPaise),
                  icon: IndianRupee,
                  tone: "sky",
                },
                {
                  label: "Units sold",
                  value: units(totals.quantity),
                  icon: Boxes,
                  tone: "violet",
                  sub: totals.freeQuantity > 0 ? `+ ${units(totals.freeQuantity)} free` : undefined,
                },
                {
                  label: "Cost",
                  value: moneyOrDash(totals.costPaise),
                  icon: Wallet,
                  tone: "amber",
                },
                {
                  label: "Profit",
                  value: moneyOrDash(totals.profitPaise),
                  icon: HandCoins,
                  tone: "emerald",
                },
              ]}
            />
            {totals.costPaise === null ? (
              <p className="text-sm text-muted-foreground">
                Cost and profit show “—” because purchase prices are hidden for your account.
              </p>
            ) : null}
            <ReportTable
              caption="Products sold, highest sales first"
              columns={columns}
              rows={data.rows}
              rowKey={(row) => row.productId}
              totalsLabel="Total"
            />
          </>
        );
      }}
    </ReportState>
  );
}

/* -------------------------------------------------------------------------- */
/* Employees                                                                  */
/* -------------------------------------------------------------------------- */

export function EmployeesReportPanel({ shopId, query }: { shopId: string; query: ReportQuery }) {
  const report = useReport(shopId, "employees", query);
  return (
    <ReportState
      query={report}
      title="employees"
      isEmpty={(data) => data.rows.length === 0}
      empty={<EmptyState icon={Users} title="No bills by anyone in this period" />}
    >
      {(data) => {
        const { totals } = data;
        const columns: ReportColumn<EmployeesRow>[] = [
          {
            key: "name",
            header: "Employee",
            primary: true,
            cell: (row) => <span className="font-semibold">{row.name}</span>,
          },
          {
            key: "bills",
            header: "Bills",
            numeric: true,
            cell: (row) => units(row.billCount),
            total: units(totals.billCount),
          },
          {
            key: "sales",
            header: "Sales",
            numeric: true,
            cell: (row) => formatPaise(row.salesPaise),
            total: formatPaise(totals.salesPaise),
          },
          {
            key: "avg",
            header: "Average bill",
            numeric: true,
            cell: (row) => formatPaise(row.avgBillPaise),
            total: formatPaise(totals.avgBillPaise),
          },
          {
            key: "cancelled",
            header: "Cancelled",
            numeric: true,
            cell: (row) => units(row.cancelledCount),
            total: units(totals.cancelledCount),
          },
        ];
        return (
          <>
            <Totals
              label="Employee totals"
              tiles={[
                {
                  label: "Sales",
                  value: formatPaise(totals.salesPaise),
                  icon: IndianRupee,
                  tone: "sky",
                },
                {
                  label: "Bills",
                  value: units(totals.billCount),
                  icon: ReceiptText,
                  tone: "indigo",
                },
                {
                  label: "Average bill",
                  value: formatPaise(totals.avgBillPaise),
                  icon: HandCoins,
                  tone: "emerald",
                },
                {
                  label: "Cancelled bills",
                  value: units(totals.cancelledCount),
                  icon: PackageX,
                  tone: "rose",
                },
              ]}
            />
            <ReportTable
              caption="Sales by employee"
              columns={columns}
              rows={data.rows}
              rowKey={(row) => row.userId}
              totalsLabel="Total"
            />
          </>
        );
      }}
    </ReportState>
  );
}

/* -------------------------------------------------------------------------- */
/* Payments                                                                   */
/* -------------------------------------------------------------------------- */

type MethodRow = { method: string; billCount?: number; amountPaise: number };

export function PaymentsReportPanel({ shopId, query }: { shopId: string; query: ReportQuery }) {
  const report = useReport(shopId, "payments", query);
  return (
    <ReportState query={report} title="payments">
      {(data) => {
        const { totals } = data;
        const atBill: MethodRow[] = data.byMethod.map((row) => ({
          method: row.method,
          billCount: row.billCount,
          amountPaise: row.collectedAtBillPaise,
        }));
        const khata: MethodRow[] = data.khataCollections.map((row) => ({
          method: row.method,
          amountPaise: row.amountPaise,
        }));
        return (
          <>
            <Totals
              label="Payment totals"
              tiles={[
                {
                  label: "Billed",
                  value: formatPaise(totals.billedPaise),
                  icon: ReceiptText,
                  tone: "sky",
                },
                {
                  label: "Collected at billing",
                  value: formatPaise(totals.collectedAtBillPaise),
                  icon: HandCoins,
                  tone: "emerald",
                },
                {
                  label: "Collected from khata",
                  value: formatPaise(totals.khataCollectedPaise),
                  icon: BookOpenCheck,
                  tone: "violet",
                },
                {
                  label: "New dues",
                  value: formatPaise(totals.outstandingCreatedPaise),
                  icon: Wallet,
                  tone: "rose",
                  sub: "Left unpaid on these bills",
                },
              ]}
            />
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <section aria-labelledby="pay-at-bill" className="space-y-3">
                <h2 id="pay-at-bill" className="text-base font-semibold">
                  Paid at billing, by method
                </h2>
                {atBill.length === 0 ? (
                  <EmptyState compact title="No payments at billing in this period" />
                ) : (
                  <ReportTable
                    caption="Paid at billing, by method"
                    rows={atBill}
                    rowKey={(row) => row.method}
                    totalsLabel="Total"
                    columns={[
                      {
                        key: "method",
                        header: "Method",
                        primary: true,
                        cell: (row) => paymentMethodLabel(row.method),
                      },
                      {
                        key: "bills",
                        header: "Bills",
                        numeric: true,
                        cell: (row) => units(row.billCount ?? 0),
                      },
                      {
                        key: "amount",
                        header: "Collected",
                        numeric: true,
                        cell: (row) => formatPaise(row.amountPaise),
                        total: formatPaise(totals.collectedAtBillPaise),
                      },
                    ]}
                  />
                )}
              </section>
              <section aria-labelledby="pay-khata" className="space-y-3">
                <h2 id="pay-khata" className="text-base font-semibold">
                  Khata payments, by method
                </h2>
                {khata.length === 0 ? (
                  <EmptyState compact title="No khata payments in this period" />
                ) : (
                  <ReportTable
                    caption="Khata payments, by method"
                    rows={khata}
                    rowKey={(row) => row.method}
                    totalsLabel="Total"
                    columns={[
                      {
                        key: "method",
                        header: "Method",
                        primary: true,
                        cell: (row) => paymentMethodLabel(row.method),
                      },
                      {
                        key: "amount",
                        header: "Collected",
                        numeric: true,
                        cell: (row) => formatPaise(row.amountPaise),
                        total: formatPaise(totals.khataCollectedPaise),
                      },
                    ]}
                  />
                )}
              </section>
            </div>
          </>
        );
      }}
    </ReportState>
  );
}

/* -------------------------------------------------------------------------- */
/* GST / tax                                                                  */
/* -------------------------------------------------------------------------- */

export function TaxReportPanel({ shopId, query }: { shopId: string; query: ReportQuery }) {
  const report = useReport(shopId, "tax", query);
  return (
    <ReportState
      query={report}
      title="GST"
      isEmpty={(data) => data.rows.length === 0}
      empty={<EmptyState icon={BadgePercent} title="No taxed sales in this period" />}
    >
      {(data) => {
        const { totals } = data;
        const columns: ReportColumn<TaxRow>[] = [
          {
            key: "rate",
            header: "GST rate",
            primary: true,
            cell: (row) => <span className="font-semibold">{formatBps(row.rateBps)}</span>,
          },
          {
            key: "taxable",
            header: "Taxable value",
            numeric: true,
            cell: (row) => formatPaise(row.taxablePaise),
            total: formatPaise(totals.taxablePaise),
          },
          {
            key: "cgst",
            header: "CGST",
            numeric: true,
            cell: (row) => formatPaise(row.cgstPaise),
            total: formatPaise(totals.cgstPaise),
          },
          {
            key: "sgst",
            header: "SGST",
            numeric: true,
            cell: (row) => formatPaise(row.sgstPaise),
            total: formatPaise(totals.sgstPaise),
          },
          {
            key: "tax",
            header: "Total tax",
            numeric: true,
            cell: (row) => formatPaise(row.taxPaise),
            total: formatPaise(totals.taxPaise),
          },
        ];
        return (
          <>
            <Totals
              label="GST totals"
              tiles={[
                {
                  label: "Taxable value",
                  value: formatPaise(totals.taxablePaise),
                  icon: IndianRupee,
                  tone: "sky",
                },
                {
                  label: "CGST",
                  value: formatPaise(totals.cgstPaise),
                  icon: BadgePercent,
                  tone: "indigo",
                },
                {
                  label: "SGST",
                  value: formatPaise(totals.sgstPaise),
                  icon: BadgePercent,
                  tone: "violet",
                },
                {
                  label: "Total tax",
                  value: formatPaise(totals.taxPaise),
                  icon: ReceiptText,
                  tone: "emerald",
                },
              ]}
            />
            <ReportTable
              caption="GST by rate"
              columns={columns}
              rows={data.rows}
              rowKey={(row) => String(row.rateBps)}
              totalsLabel="Total"
            />
          </>
        );
      }}
    </ReportState>
  );
}

/* -------------------------------------------------------------------------- */
/* Inventory                                                                  */
/* -------------------------------------------------------------------------- */

export function StockStateBadge({ state }: { state: string }) {
  if (state === "out")
    return (
      <StatusBadge tone="danger" icon={PackageX}>
        Out of stock
      </StatusBadge>
    );
  if (state === "low")
    return (
      <StatusBadge tone="warning" icon={TriangleAlert}>
        Low
      </StatusBadge>
    );
  if (state === "ok")
    return (
      <StatusBadge tone="success" icon={CheckCircle2}>
        In stock
      </StatusBadge>
    );
  return <StatusBadge tone="neutral">{state}</StatusBadge>;
}

export function InventoryReportPanel({ shopId, query }: { shopId: string; query: ReportQuery }) {
  const report = useReport(shopId, "inventory", query);
  return (
    <ReportState
      query={report}
      title="inventory"
      isEmpty={(data) => data.rows.length === 0}
      empty={<EmptyState icon={Boxes} title="No products yet" />}
    >
      {(data) => {
        const { totals } = data;
        const columns: ReportColumn<InventoryRow>[] = [
          {
            key: "product",
            header: "Product",
            primary: true,
            cell: (row) => (
              <Link
                href={`/business/${shopId}/products/${row.productId}` as Route}
                className="hover:underline"
              >
                {productCell(row)}
              </Link>
            ),
          },
          { key: "state", header: "Status", cell: (row) => <StockStateBadge state={row.state} /> },
          {
            key: "available",
            header: "In stock",
            numeric: true,
            cell: (row) => units(row.available),
            total: units(totals.totalUnits),
          },
          {
            key: "threshold",
            header: "Low at",
            numeric: true,
            cell: (row) => units(row.lowStockThreshold),
          },
          { key: "in", header: "Stock in", numeric: true, cell: (row) => units(row.inQuantity) },
          { key: "out", header: "Stock out", numeric: true, cell: (row) => units(row.outQuantity) },
          {
            key: "price",
            header: "Purchase price",
            numeric: true,
            cell: (row) => moneyOrDash(row.purchasePricePaise),
          },
          {
            key: "value",
            header: "Stock value",
            numeric: true,
            cell: (row) => moneyOrDash(row.stockValuePaise),
            total: moneyOrDash(totals.stockValuePaise),
          },
        ];
        return (
          <>
            <Totals
              label="Inventory totals"
              tiles={[
                {
                  label: "Products",
                  value: units(totals.products),
                  icon: Boxes,
                  tone: "sky",
                  sub: `${units(totals.totalUnits)} units in stock`,
                },
                {
                  label: "Stock value",
                  value: moneyOrDash(totals.stockValuePaise),
                  icon: Wallet,
                  tone: "emerald",
                  sub: "At purchase price",
                },
                {
                  label: "Low stock",
                  value: units(totals.lowStockCount),
                  icon: TriangleAlert,
                  tone: "amber",
                },
                {
                  label: "Out of stock",
                  value: units(totals.outOfStockCount),
                  icon: PackageX,
                  tone: "rose",
                },
              ]}
            />
            <p className="text-sm text-muted-foreground">
              Stock in and out count stock movements within the range; “In stock” is the quantity
              now.
            </p>
            <ReportTable
              caption="Stock by product"
              columns={columns}
              rows={data.rows}
              rowKey={(row) => row.productId}
              totalsLabel="Total"
            />
          </>
        );
      }}
    </ReportState>
  );
}

/* -------------------------------------------------------------------------- */
/* Khata                                                                      */
/* -------------------------------------------------------------------------- */

export function KhataReportPanel({ shopId, query }: { shopId: string; query: ReportQuery }) {
  const report = useReport(shopId, "khata", query);
  return (
    <ReportState
      query={report}
      title="khata"
      isEmpty={(data) => data.rows.length === 0}
      empty={<EmptyState icon={BookOpenCheck} title="Nobody owes the shop right now" />}
    >
      {(data) => {
        const columns: ReportColumn<KhataRow>[] = [
          {
            key: "name",
            header: "Customer",
            primary: true,
            cell: (row) => (
              <Link
                href={customerKhataHref(shopId, row.shopCustomerId)}
                className="font-semibold hover:underline"
              >
                {row.name}
              </Link>
            ),
          },
          { key: "phone", header: "Phone", cell: (row) => formatPhone(row.phone) || "—" },
          {
            key: "balance",
            header: "Balance due",
            numeric: true,
            cell: (row) => <span className="font-semibold">{formatPaise(row.balancePaise)}</span>,
            total: formatPaise(data.totals.totalPendingPaise),
          },
          {
            key: "last",
            header: "Last payment",
            cell: (row) => (row.lastPaymentAt ? formatShortDate(row.lastPaymentAt) : "—"),
          },
          {
            key: "oldest",
            header: "Oldest due",
            cell: (row) => (row.oldestDueDate ? formatIsoDate(row.oldestDueDate) : "—"),
          },
        ];
        return (
          <>
            <Totals
              label="Khata totals"
              tiles={[
                {
                  label: "Total pending",
                  value: formatPaise(data.totals.totalPendingPaise),
                  icon: BookOpenCheck,
                  tone: "amber",
                },
                {
                  label: "Customers with due",
                  value: units(data.totals.customersWithDue),
                  icon: Users,
                  tone: "violet",
                },
              ]}
            />
            <ReportTable
              caption="Pending khata by customer"
              columns={columns}
              rows={data.rows}
              rowKey={(row) => row.shopCustomerId}
              totalsLabel="Total"
            />
          </>
        );
      }}
    </ReportState>
  );
}
