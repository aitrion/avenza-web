"use client";

import { Banknote, ExternalLink, Smartphone } from "lucide-react";
import type { ReactNode } from "react";

import { CopyButton } from "@/components/data/copy-button";
import { QrCode } from "@/components/data/qr-code";
import type { BankDetails } from "@/features/shops/schemas";
import { formatPaise } from "@/lib/format/money";
import { buildUpiLink } from "@/lib/payments/upi";

interface UpiPayPanelProps {
  upiId: string | null;
  upiName: string | null;
  /** The shop's uploaded QR (public URL), shown instead of a generated one. */
  qrImageUrl: string | null;
  shopName: string;
  /** The server's total; null while it is being calculated. */
  amountPaise: number | null;
  /** Only once the order exists: added to the UPI link as `tn`. */
  orderNumber?: string;
}

/**
 * How to pay by UPI: the shop's QR (its uploaded image, or one generated here
 * from the UPI ID with the server's total), the UPI ID with a copy button and a
 * "Pay by UPI app" link that opens the UPI app on a phone. The customer pays in
 * their own app; the shop confirms the payment by hand.
 */
export function UpiPayPanel({
  upiId,
  upiName,
  qrImageUrl,
  shopName,
  amountPaise,
  orderNumber,
}: UpiPayPanelProps) {
  const link =
    upiId && amountPaise !== null
      ? buildUpiLink({
          upiId,
          name: upiName || shopName,
          amountPaise,
          ...(orderNumber ? { note: orderNumber } : {}),
        })
      : null;

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
      <div className="mx-auto shrink-0 rounded-2xl border border-slate-200 bg-white p-2 sm:mx-0">
        {qrImageUrl ? (
          // The shop's own QR image from the public marketplace endpoint.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={qrImageUrl}
            alt={`UPI QR code for ${shopName}`}
            width={184}
            height={184}
            className="size-[184px] rounded-lg object-contain"
          />
        ) : link ? (
          <QrCode value={link} size={184} label={`UPI QR code to pay ${shopName}`} />
        ) : (
          <div className="flex size-[184px] items-center justify-center p-4 text-center text-sm text-muted-foreground">
            The QR appears once the total is ready.
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1 space-y-3 text-sm">
        {amountPaise !== null ? (
          <p>
            Pay <strong className="text-base tabular-nums">{formatPaise(amountPaise)}</strong> to{" "}
            {upiName || shopName}
            {qrImageUrl ? ". Enter this amount in your UPI app." : "."}
          </p>
        ) : null}
        {upiId ? (
          <div>
            <p className="text-muted-foreground">UPI ID</p>
            <div className="mt-1 flex items-center gap-2">
              <span className="min-w-0 font-mono font-semibold break-all">{upiId}</span>
              <CopyButton value={upiId} label="UPI ID" />
            </div>
          </div>
        ) : null}
        {link ? (
          <a
            href={link}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-linear-to-br from-primary to-primary-dark px-4 font-semibold text-white shadow-brand transition hover:opacity-95"
          >
            <Smartphone aria-hidden="true" className="size-4" />
            Pay by UPI app
            <ExternalLink aria-hidden="true" className="size-4" />
          </a>
        ) : null}
        <p className="text-xs text-muted-foreground">
          Scan with any UPI app, or use the button on your phone. After paying, enter the UPI
          transaction ID (UTR) so the shop can match your payment.
          {orderNumber ? ` Add ${orderNumber} as the note if your app asks.` : ""}
        </p>
      </div>
    </div>
  );
}

/** The shop's bank account with copy buttons for the parts people type. */
export function BankPayPanel({
  bank,
  amountPaise,
  orderNumber,
}: {
  bank: BankDetails;
  amountPaise: number | null;
  orderNumber?: string;
}) {
  return (
    <div className="space-y-3 text-sm">
      {amountPaise !== null ? (
        <p>
          Transfer <strong className="text-base tabular-nums">{formatPaise(amountPaise)}</strong> to
          this account{orderNumber ? ` and write ${orderNumber} in the remarks` : ""}.
        </p>
      ) : null}
      <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
        <BankRow label="Account name" value={bank.accountName} copy />
        <BankRow label="Account number" value={bank.accountNumber} copy mono />
        <BankRow label="IFSC" value={bank.ifsc} copy mono />
        <BankRow label="Bank" value={[bank.bankName, bank.branch].filter(Boolean).join(", ")} />
      </dl>
      <p className="text-xs text-muted-foreground">
        After the transfer, enter the reference number (UTR) so the shop can match your payment.
      </p>
    </div>
  );
}

function BankRow({
  label,
  value,
  copy = false,
  mono = false,
}: {
  label: string;
  value: string;
  copy?: boolean;
  mono?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 px-3 py-2">
      <dt className="w-full text-xs text-muted-foreground sm:w-32 sm:shrink-0 sm:text-sm">
        {label}
      </dt>
      <dd className={`min-w-0 flex-1 font-semibold break-all ${mono ? "font-mono" : ""}`}>
        {value}
      </dd>
      {copy ? <CopyButton value={value} label={label} /> : null}
    </div>
  );
}

/** Cash: at the shop on pickup, or to the delivery person. */
export function CashPayNote({ fulfilment }: { fulfilment: string }) {
  return (
    <p className="flex items-start gap-2 text-sm">
      <Banknote aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success-strong" />
      {fulfilment === "delivery"
        ? "Cash on delivery: pay when your order arrives."
        : "Pay at the shop on pickup."}
    </p>
  );
}

export function PaySection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
      {children}
    </section>
  );
}
