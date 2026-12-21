"use client";

import { useQuery } from "@tanstack/react-query";
import { Ban, CheckCircle2, HandCoins, ScanBarcode, UserRound } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { CardTitle, DashCard } from "@/components/dashboard";
import { DetailItem, DetailList } from "@/components/data/detail-list";
import { BackLink } from "@/components/layout/back-link";
import { LoadingState, PermissionDeniedState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { hasPermission, PERMISSIONS } from "@/features/auth/permissions";
import { customerQueries } from "@/features/customers/queries";
import { RecordPaymentDialog } from "@/features/khata/components/record-payment-dialog";
import { shopSettingsQueries } from "@/features/shop-settings/queries";
import { useActiveMembership } from "@/hooks/use-active-membership";
import { formatDateTime } from "@/lib/format/date";
import { formatPaise } from "@/lib/format/money";

import { billsHref, customerHref, newBillHref } from "../links";
import { billQueries } from "../queries";
import { isCancelled, paymentMethodLabel, type Bill } from "../schemas";
import { BillStatusBadge, PaymentStatusBadge } from "./bill-bits";
import { BillInvoice, type InvoicePaymentDetails } from "./bill-invoice";
import { CancelBillDialog } from "./cancel-bill-dialog";
import { InvoiceActions } from "./invoice-actions";

/**
 * /business/[shopId]/bills/[billId]: the A4 invoice with print, PDF and
 * WhatsApp, the payment block (owner: record a khata payment for the due) and
 * cancel (owner: bill.cancel). An employee viewing another's bill gets 404
 * from the server.
 */
export function BillView({ shopId, billId }: { shopId: string; billId: string }) {
  const { membership, memberships } = useActiveMembership();
  const can = (permission: string) => hasPermission(membership, permission);
  const canView = can(PERMISSIONS.billViewAll) || can(PERMISSIONS.billViewOwn);
  const bill = useQuery({ ...billQueries.detail(shopId, billId), enabled: canView });
  const shop = useQuery({
    ...shopSettingsQueries.detail(shopId),
    enabled: canView && can(PERMISSIONS.shopView),
  });
  const justSaved = useSearchParams().get("saved") === "1";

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

  const payment = shop.data?.settings.payment;
  const paymentDetails: InvoicePaymentDetails | null = payment
    ? { upiId: payment.upiId, upiName: payment.upiName, bank: payment.bank }
    : null;

  return (
    <div className="space-y-5">
      <div className="print:hidden">
        <BackLink href={billsHref(shopId)}>All bills</BackLink>
      </div>
      <QueryState
        query={bill}
        errorTitle="We couldn't load this bill"
        loading={<LoadingState label="Loading bill…" rows={8} />}
      >
        {(data) => (
          <BillViewBody
            shopId={shopId}
            bill={data}
            paymentDetails={paymentDetails}
            justSaved={justSaved}
            canCreate={can(PERMISSIONS.billCreate)}
            canCancel={can(PERMISSIONS.billCancel)}
            canRecordPayment={can(PERMISSIONS.khataManage)}
            canViewCustomer={can(PERMISSIONS.customerView)}
          />
        )}
      </QueryState>
    </div>
  );
}

interface BodyProps {
  shopId: string;
  bill: Bill;
  paymentDetails: InvoicePaymentDetails | null;
  justSaved: boolean;
  canCreate: boolean;
  canCancel: boolean;
  canRecordPayment: boolean;
  canViewCustomer: boolean;
}

function BillViewBody({
  shopId,
  bill,
  paymentDetails,
  justSaved,
  canCreate,
  canCancel,
  canRecordPayment,
  canViewCustomer,
}: BodyProps) {
  const [cancelling, setCancelling] = useState(false);
  const [paying, setPaying] = useState(false);
  const cancelled = isCancelled(bill);
  const customerId = bill.customer.shopCustomerId;
  const showRecordPayment =
    canRecordPayment && !cancelled && bill.payment.duePaise > 0 && customerId !== null;
  const customer = useQuery({
    ...customerQueries.detail(shopId, customerId ?? ""),
    enabled: showRecordPayment && canViewCustomer,
  });

  return (
    <div className="space-y-5">
      {justSaved && !cancelled ? (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between print:hidden"
        >
          <p className="flex items-center gap-2 font-semibold text-emerald-900">
            <CheckCircle2 aria-hidden="true" className="size-5" />
            Bill {bill.invoiceNumber} saved. Print it or start the next one.
          </p>
          {canCreate ? (
            <Button asChild size="lg">
              <Link href={newBillHref(shopId)}>
                <ScanBarcode aria-hidden="true" />
                New bill
              </Link>
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between print:hidden">
        <div>
          <h1 className="flex flex-wrap items-center gap-2 text-[clamp(1.375rem,1vw+1.1rem,1.75rem)] leading-tight">
            {bill.invoiceNumber}
            <BillStatusBadge status={bill.status} />
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {bill.customer.name || "Walk-in customer"} · {formatPaise(bill.totals.grandTotalPaise)}{" "}
            · created by {bill.createdBy.name}, {formatDateTime(bill.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <InvoiceActions bill={bill} paymentDetails={paymentDetails} />
          {canCreate && !justSaved ? (
            <Button asChild variant="outline">
              <Link href={newBillHref(shopId)}>
                <ScanBarcode aria-hidden="true" />
                New bill
              </Link>
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start">
        <div data-print-area>
          <BillInvoice bill={bill} paymentDetails={paymentDetails} />
        </div>

        <aside aria-label="Bill payment and actions" className="space-y-4 print:hidden">
          <DashCard>
            <CardTitle title="Payment" />
            <DetailList columns={1} className="mt-3">
              <DetailItem label="Status">
                <PaymentStatusBadge status={bill.payment.status} />
              </DetailItem>
              <DetailItem label="Method">{paymentMethodLabel(bill.payment.method)}</DetailItem>
              <DetailItem label="Paid">{formatPaise(bill.payment.paidPaise)}</DetailItem>
              <DetailItem label="Due">
                {bill.payment.duePaise > 0 ? (
                  <span className="font-semibold text-red-700">
                    {formatPaise(bill.payment.duePaise)}
                  </span>
                ) : (
                  "None"
                )}
              </DetailItem>
            </DetailList>
            <div className="mt-4 flex flex-col gap-2">
              {showRecordPayment ? (
                <Button type="button" onClick={() => setPaying(true)}>
                  <HandCoins aria-hidden="true" />
                  Record payment
                </Button>
              ) : null}
              {customerId && canViewCustomer ? (
                <Button asChild variant="outline">
                  <Link href={customerHref(shopId, customerId)}>
                    <UserRound aria-hidden="true" />
                    Customer profile
                  </Link>
                </Button>
              ) : null}
            </div>
          </DashCard>

          {canCancel && !cancelled ? (
            <DashCard>
              <CardTitle title="Cancel bill" hint="Puts the stock back and removes the due" />
              <Button
                type="button"
                variant="outline"
                className="mt-3 w-full border-red-200 text-red-700 hover:bg-red-50"
                onClick={() => setCancelling(true)}
              >
                <Ban aria-hidden="true" />
                Cancel bill
              </Button>
            </DashCard>
          ) : null}
        </aside>
      </div>

      {canCancel && !cancelled ? (
        <CancelBillDialog
          shopId={shopId}
          bill={bill}
          open={cancelling}
          onOpenChange={setCancelling}
        />
      ) : null}
      {showRecordPayment && customerId ? (
        <RecordPaymentDialog
          shopId={shopId}
          customerId={customerId}
          customerName={bill.customer.name}
          balancePaise={customer.data?.khataBalancePaise ?? bill.payment.duePaise}
          bill={{
            id: bill.id,
            invoiceNumber: bill.invoiceNumber,
            duePaise: bill.payment.duePaise,
          }}
          open={paying}
          onOpenChange={setPaying}
        />
      ) : null}
    </div>
  );
}
