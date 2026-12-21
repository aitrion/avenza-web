"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ChevronRight,
  IndianRupee,
  ReceiptText,
  ScanBarcode,
  Wallet,
  HandCoins,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { KpiTile } from "@/components/dashboard";
import {
  CardDetail,
  cardActionClass,
  DesktopTable,
  MobileCard,
  MobileList,
} from "@/components/data/mobile-list";
import { ListMetaBar, Pagination } from "@/components/data/pagination";
import { filterSelectClass, SearchBar } from "@/components/data/search-bar";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState, LoadingState, PermissionDeniedState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { hasPermission, PERMISSIONS } from "@/features/auth/permissions";
import { formatPhone } from "@/features/customers/schemas";
import { employeeQueries } from "@/features/employees/queries";
import { useActiveMembership } from "@/hooks/use-active-membership";
import { useListParams } from "@/hooks/use-list-params";
import {
  DATE_RANGE_LABELS,
  DATE_RANGE_PRESETS,
  dateRangeForPreset,
  formatIsoDate,
  todayIsoDate,
  type DateRangePreset,
} from "@/lib/format/date";
import { formatPaise } from "@/lib/format/money";

import { billHref, newBillHref } from "../links";
import { billQueries } from "../queries";
import {
  BILL_SORT_LABELS,
  BILL_SORTS,
  BILL_STATUS_FILTERS,
  PAYMENT_METHOD_FILTERS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_FILTERS,
  PAYMENT_STATUS_LABELS,
  paymentMethodLabel,
  type BillSort,
  type BillStatusFilter,
  type BillSummary,
  type PaymentMethodFilter,
  type PaymentStatusFilter,
} from "../schemas";
import { BillStatusBadge, PaymentStatusBadge } from "./bill-bits";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * /business/[shopId]/bills (jai-mata-di bills list): search, date presets,
 * status, payment and employee filters, a summary strip from the server and a
 * table (cards on phones). Without bill.view_all the server returns only the
 * caller's bills, so the page says "Your bills" and hides the employee filter.
 */
export function BillsList({ shopId }: { shopId: string }) {
  const { membership, memberships } = useActiveMembership();
  const can = (permission: string) => hasPermission(membership, permission);
  const viewAll = can(PERMISSIONS.billViewAll);
  const canView = viewAll || can(PERMISSIONS.billViewOwn);
  const { params, setParams } = useListParams(
    {
      q: "",
      range: "all" as DateRangePreset,
      from: "",
      to: "",
      status: "all" as BillStatusFilter,
      paymentStatus: "all" as PaymentStatusFilter,
      paymentMethod: "all" as PaymentMethodFilter,
      createdBy: "",
      sort: "-createdAt" as BillSort,
    },
    {
      range: DATE_RANGE_PRESETS,
      status: BILL_STATUS_FILTERS,
      paymentStatus: PAYMENT_STATUS_FILTERS,
      paymentMethod: PAYMENT_METHOD_FILTERS,
      sort: BILL_SORTS,
    },
  );
  const range = dateRangeForPreset(params.range, {
    from: ISO_DATE.test(params.from) ? params.from : "",
    to: ISO_DATE.test(params.to) ? params.to : "",
  });
  const bills = useQuery({
    ...billQueries.list(shopId, {
      q: params.q,
      from: range.from,
      to: range.to,
      status: params.status,
      paymentStatus: params.paymentStatus,
      paymentMethod: params.paymentMethod,
      createdBy: viewAll ? params.createdBy : "",
      sort: params.sort,
      page: params.page,
      pageSize: params.pageSize,
    }),
    enabled: canView,
  });
  const showEmployeeFilter = viewAll && can(PERMISSIONS.staffView);
  const employees = useQuery({ ...employeeQueries.list(shopId), enabled: showEmployeeFilter });

  if (memberships === undefined) return <LoadingState label="Loading shop…" rows={6} />;
  if (!membership || !canView) {
    return (
      <PermissionDeniedState
        title="You can't see this shop's bills"
        action={
          <Button asChild variant="outline">
            <Link href={`/business/${shopId}` as Route}>Back to the dashboard</Link>
          </Button>
        }
      />
    );
  }

  const filtered =
    params.q !== "" ||
    params.range !== "all" ||
    params.status !== "all" ||
    params.paymentStatus !== "all" ||
    params.paymentMethod !== "all" ||
    params.createdBy !== "";
  const newBill = can(PERMISSIONS.billCreate) ? (
    <Button asChild>
      <Link href={newBillHref(shopId)}>
        <ScanBarcode aria-hidden="true" />
        New bill
      </Link>
    </Button>
  ) : null;
  const today = todayIsoDate();
  const summary = bills.data?.summary;

  return (
    <div className="space-y-5">
      <PageHeader
        icon={ReceiptText}
        title={viewAll ? "Bills" : "Your bills"}
        description={
          viewAll
            ? "Every bill in this shop: search, filter and open to print."
            : "Bills you created. Open one to print or share it."
        }
        actions={newBill}
      />

      <SearchBar
        key={params.q}
        label="Search bills"
        placeholder="Invoice no., customer name or phone"
        defaultValue={params.q}
        onSearch={(q) => setParams({ q })}
      />

      <div className="grid grid-cols-2 gap-2 card-surface p-3 sm:flex sm:flex-wrap sm:items-end sm:p-4">
        <FilterSelect
          id="bill-range"
          label="Date"
          value={params.range}
          onChange={(value) => setParams({ range: value as DateRangePreset })}
          options={DATE_RANGE_PRESETS.map((preset) => ({
            value: preset,
            label: DATE_RANGE_LABELS[preset],
          }))}
        />
        {params.range === "custom" ? (
          <>
            <DateFilter
              id="bill-from"
              label="From"
              value={params.from}
              max={params.to || today}
              onChange={(from) => setParams({ from })}
            />
            <DateFilter
              id="bill-to"
              label="To"
              value={params.to}
              min={params.from || undefined}
              max={today}
              onChange={(to) => setParams({ to })}
            />
          </>
        ) : null}
        <FilterSelect
          id="bill-payment-status"
          label="Payment"
          value={params.paymentStatus}
          onChange={(value) => setParams({ paymentStatus: value as PaymentStatusFilter })}
          options={PAYMENT_STATUS_FILTERS.map((status) => ({
            value: status,
            label: status === "all" ? "Any payment" : PAYMENT_STATUS_LABELS[status],
          }))}
        />
        <FilterSelect
          id="bill-method"
          label="Method"
          value={params.paymentMethod}
          onChange={(value) => setParams({ paymentMethod: value as PaymentMethodFilter })}
          options={PAYMENT_METHOD_FILTERS.map((method) => ({
            value: method,
            label: method === "all" ? "Any method" : PAYMENT_METHOD_LABELS[method],
          }))}
        />
        <FilterSelect
          id="bill-status"
          label="Status"
          value={params.status}
          onChange={(value) => setParams({ status: value as BillStatusFilter })}
          options={[
            { value: "all", label: "All bills" },
            { value: "completed", label: "Completed" },
            { value: "cancelled", label: "Cancelled" },
          ]}
        />
        {showEmployeeFilter ? (
          <FilterSelect
            id="bill-created-by"
            label="Created by"
            value={params.createdBy}
            onChange={(createdBy) => setParams({ createdBy })}
            options={[
              { value: "", label: "Everyone" },
              ...(employees.data ?? []).flatMap((employee) =>
                employee.userId ? [{ value: employee.userId, label: employee.name }] : [],
              ),
            ]}
          />
        ) : null}
        <FilterSelect
          id="bill-sort"
          label="Sort"
          value={params.sort}
          onChange={(value) => setParams({ sort: value as BillSort })}
          options={BILL_SORTS.map((sort) => ({ value: sort, label: BILL_SORT_LABELS[sort] }))}
        />
      </div>

      {summary ? (
        <section
          aria-label="Bills summary"
          className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4"
        >
          <KpiTile
            tone="sky"
            label="Bills"
            icon={ReceiptText}
            value={summary.count.toLocaleString("en-IN")}
          />
          <KpiTile
            tone="indigo"
            label="Total billed"
            icon={IndianRupee}
            value={formatPaise(summary.grandTotalPaise)}
          />
          <KpiTile
            tone="emerald"
            label="Paid"
            icon={HandCoins}
            value={formatPaise(summary.paidPaise)}
          />
          <KpiTile tone="rose" label="Due" icon={Wallet} value={formatPaise(summary.duePaise)} />
        </section>
      ) : null}

      <QueryState
        query={bills}
        errorTitle="We couldn't load bills"
        loading={<LoadingState label="Loading bills…" rows={6} />}
        isEmpty={(page) => page.data.length === 0}
        empty={
          <EmptyState
            icon={ReceiptText}
            title={filtered ? "No bills match" : "No bills yet"}
            description={
              filtered ? "Try another search, date or filter." : "Saved bills appear here."
            }
            action={
              filtered ? (
                <Button
                  variant="outline"
                  onClick={() =>
                    setParams({
                      q: "",
                      range: "all",
                      from: "",
                      to: "",
                      status: "all",
                      paymentStatus: "all",
                      paymentMethod: "all",
                      createdBy: "",
                    })
                  }
                >
                  Clear filters
                </Button>
              ) : (
                newBill
              )
            }
          />
        }
      >
        {(page) => (
          <div
            className="space-y-4"
            style={{ opacity: bills.isPlaceholderData ? 0.6 : 1 }}
            aria-busy={bills.isPlaceholderData || undefined}
          >
            <ListMetaBar
              meta={page.meta}
              itemLabel="bills"
              onPageSizeChange={(pageSize) => setParams({ pageSize })}
            />
            <MobileList label="Bills">
              {page.data.map((bill) => (
                <BillCard key={bill.id} shopId={shopId} bill={bill} showCreator={viewAll} />
              ))}
            </MobileList>
            <DesktopTable>
              <BillsTable shopId={shopId} bills={page.data} showCreator={viewAll} />
            </DesktopTable>
            <Pagination
              label="Bills pages"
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

function FilterSelect({
  id,
  label,
  value,
  onChange,
  options,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="text-xs font-semibold text-muted-foreground">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={filterSelectClass}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function DateFilter({
  id,
  label,
  value,
  min,
  max,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  min?: string | undefined;
  max?: string | undefined;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="text-xs font-semibold text-muted-foreground">
        {label}
      </label>
      <input
        id={id}
        type="date"
        value={value}
        min={min}
        max={max}
        onChange={(event) => onChange(event.target.value)}
        className={filterSelectClass}
      />
    </div>
  );
}

/**
 * The bills table, reused by the customer profile's purchase history and
 * (later) the dashboards.
 */
export function BillsTable({
  shopId,
  bills,
  showCreator,
}: {
  shopId: string;
  bills: BillSummary[];
  showCreator: boolean;
}) {
  return (
    <table>
      <caption className="sr-only">Bills</caption>
      <thead>
        <tr>
          <th scope="col">Invoice</th>
          <th scope="col">Customer</th>
          <th scope="col" className="text-right">
            Amount
          </th>
          <th scope="col">Payment</th>
          {showCreator ? <th scope="col">Created by</th> : null}
          <th scope="col">
            <span className="sr-only">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {bills.map((bill) => (
          <tr key={bill.id}>
            <td>
              <Link
                href={billHref(shopId, bill.id)}
                className="font-semibold text-foreground hover:text-primary-dark"
              >
                {bill.invoiceNumber}
              </Link>
              <p className="text-xs text-muted-foreground">
                {formatIsoDate(bill.billDate)} · {bill.itemCount} item
                {bill.itemCount === 1 ? "" : "s"}
              </p>
              {bill.status === "cancelled" ? (
                <div className="mt-1">
                  <BillStatusBadge status={bill.status} />
                </div>
              ) : null}
            </td>
            <td>
              <p className="font-medium text-foreground">{bill.customer.name || "Walk-in"}</p>
              {bill.customer.phone ? (
                <p className="text-xs text-muted-foreground">{formatPhone(bill.customer.phone)}</p>
              ) : null}
            </td>
            <td className="text-right font-semibold tabular-nums">
              <span className={bill.status === "cancelled" ? "line-through opacity-70" : undefined}>
                {formatPaise(bill.grandTotalPaise)}
              </span>
            </td>
            <td>
              <div className="flex flex-col gap-1">
                <PaymentStatusBadge status={bill.payment.status} />
                <span className="text-xs text-muted-foreground">
                  {paymentMethodLabel(bill.payment.method)}
                  {bill.payment.duePaise > 0 ? ` · due ${formatPaise(bill.payment.duePaise)}` : ""}
                </span>
              </div>
            </td>
            {showCreator ? <td className="text-muted-foreground">{bill.createdBy.name}</td> : null}
            <td className="text-right">
              <Link
                href={billHref(shopId, bill.id)}
                className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-primary-dark hover:bg-accent"
              >
                View <ChevronRight aria-hidden="true" className="size-4" />
                <span className="sr-only">{bill.invoiceNumber}</span>
              </Link>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** One bill as a phone card (reused by the customer profile). */
export function BillCard({
  shopId,
  bill,
  showCreator,
}: {
  shopId: string;
  bill: BillSummary;
  showCreator: boolean;
}) {
  return (
    <MobileCard
      title={bill.invoiceNumber}
      subtitle={`${formatIsoDate(bill.billDate)} · ${bill.customer.name || "Walk-in"}`}
      badge={
        bill.status === "cancelled" ? (
          <BillStatusBadge status={bill.status} />
        ) : (
          <PaymentStatusBadge status={bill.payment.status} />
        )
      }
      actions={
        <Link href={billHref(shopId, bill.id)} className={`${cardActionClass} flex-1`}>
          View bill <span className="sr-only">{bill.invoiceNumber}</span>
        </Link>
      }
    >
      <CardDetail label="Amount">{formatPaise(bill.grandTotalPaise)}</CardDetail>
      <CardDetail label="Method">{paymentMethodLabel(bill.payment.method)}</CardDetail>
      {bill.payment.duePaise > 0 ? (
        <CardDetail label="Due">{formatPaise(bill.payment.duePaise)}</CardDetail>
      ) : null}
      {showCreator ? <CardDetail label="Created by">{bill.createdBy.name}</CardDetail> : null}
    </MobileCard>
  );
}
