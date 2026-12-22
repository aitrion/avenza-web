"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { CardTitle, DashCard } from "@/components/dashboard";
import { DetailItem, DetailList } from "@/components/data/detail-list";
import { BackLink } from "@/components/layout/back-link";
import { LoadingState, QueryState } from "@/components/states";
import { BillStatusBadge, PaymentStatusBadge } from "@/features/billing/components/bill-bits";
import {
  BillInvoice,
  type InvoicePaymentDetails,
} from "@/features/billing/components/bill-invoice";
import { InvoiceActions } from "@/features/billing/components/invoice-actions";
import { isCancelled, paymentMethodLabel } from "@/features/billing/schemas";
import { marketplaceQueries } from "@/features/marketplace/queries";
import { formatDateTime } from "@/lib/format/date";
import { formatPaise } from "@/lib/format/money";

import { myBillsHref, myShopKhataHref } from "../links";
import { accountQueries } from "../queries";
import type { MyBill } from "../schemas";

/**
 * /account/bills/[billId]: the shop's A4 invoice, read-only, with print and
 * PDF. When the bill has a due and the API sends the shop's id, the invoice
 * prints the shop's current UPI and bank details so the customer can pay.
 */
export function MyBillView({ billId }: { billId: string }) {
  const bill = useQuery(accountQueries.bill(billId));
  return (
    <div className="space-y-5">
      <div className="print:hidden">
        <BackLink href={myBillsHref}>All bills</BackLink>
      </div>
      <QueryState
        query={bill}
        errorTitle="We couldn't load this bill"
        loading={<LoadingState label="Loading bill…" rows={8} />}
      >
        {(data) => <MyBillBody bill={data} />}
      </QueryState>
    </div>
  );
}

function MyBillBody({ bill }: { bill: MyBill }) {
  const cancelled = isCancelled(bill);
  const hasDue = !cancelled && bill.payment.duePaise > 0;
  const options = useQuery({
    ...marketplaceQueries.paymentOptions(bill.shopId ?? ""),
    enabled: hasDue && bill.shopId !== null,
  });
  const paymentDetails: InvoicePaymentDetails | null =
    hasDue && options.data
      ? {
          upiId: options.data.acceptUpi ? options.data.upiId : null,
          upiName: options.data.upiName,
          bank: options.data.acceptBankTransfer ? options.data.bank : null,
        }
      : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between print:hidden">
        <div>
          <h1 className="flex flex-wrap items-center gap-2 text-[clamp(1.375rem,1vw+1.1rem,1.75rem)] leading-tight">
            {bill.invoiceNumber}
            <BillStatusBadge status={bill.status} />
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {bill.shopName} · {formatPaise(bill.totals.grandTotalPaise)} ·{" "}
            {formatDateTime(bill.createdAt)}
          </p>
        </div>
        <InvoiceActions bill={bill} paymentDetails={paymentDetails} showWhatsApp={false} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_18rem] xl:items-start">
        <div data-print-area className="min-w-0 overflow-x-auto">
          <BillInvoice bill={bill} paymentDetails={paymentDetails} />
        </div>
        <aside aria-label="Bill payment" className="space-y-4 print:hidden">
          <DashCard>
            <CardTitle title="Payment" />
            <DetailList columns={1} className="mt-3">
              <DetailItem label="Status">
                <PaymentStatusBadge status={bill.payment.status} />
              </DetailItem>
              <DetailItem label="Method">{paymentMethodLabel(bill.payment.method)}</DetailItem>
              <DetailItem label="Paid">{formatPaise(bill.payment.paidPaise)}</DetailItem>
              <DetailItem label="Due">
                {hasDue ? (
                  <span className="font-semibold text-red-700">
                    {formatPaise(bill.payment.duePaise)}
                  </span>
                ) : (
                  "None"
                )}
              </DetailItem>
            </DetailList>
            {hasDue ? (
              <p className="mt-3 text-sm text-muted-foreground">
                The due is on your khata with {bill.shopName}. Pay the shop directly; it records the
                payment.
                {bill.shopId ? (
                  <>
                    {" "}
                    <Link
                      href={myShopKhataHref(bill.shopId)}
                      className="font-semibold text-primary-dark hover:underline"
                    >
                      See your khata
                    </Link>
                    .
                  </>
                ) : null}
              </p>
            ) : null}
          </DashCard>
        </aside>
      </div>
    </div>
  );
}
