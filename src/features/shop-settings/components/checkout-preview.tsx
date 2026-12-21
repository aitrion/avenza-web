"use client";

import { Banknote, Building2, Eye, Smartphone } from "lucide-react";

import { CardTitle, DashCard } from "@/components/dashboard";
import { QrCode } from "@/components/data/qr-code";
import { StatusBadge } from "@/components/data/status-badge";
import { buildUpiLink, UPI_ID_PATTERN } from "@/lib/payments/upi";

import type { PaymentSettingsFormInput } from "../schemas";
import { PaymentQrImage } from "./payment-qr-image";

interface CheckoutPreviewProps {
  shopName: string;
  values: PaymentSettingsFormInput;
  /** Object URL of the uploaded QR image, when there is one. */
  qrImageUrl: string | null;
}

/**
 * "What customers will see at checkout" (M2 addendum): the modes switched on,
 * the UPI QR (uploaded image, or one generated here from the UPI ID) and the
 * bank details. Updates as the owner types. At checkout the order amount is
 * added to the UPI link by the server's total.
 */
export function CheckoutPreview({ shopName, values, qrImageUrl }: CheckoutPreviewProps) {
  const upiId = values.upiId.trim();
  const upiName = values.upiName.trim();
  const upiValid = UPI_ID_PATTERN.test(upiId);
  const bank = values.bank;
  const ifsc = bank.ifsc.trim().toUpperCase();
  const hasBank = bank.accountName.trim() !== "" && bank.accountNumber.trim() !== "";
  const nothingOn = !values.acceptCash && !values.acceptUpi && !values.acceptBankTransfer;

  return (
    <DashCard aria-labelledby="checkout-preview-title" className="bg-slate-50/60">
      <CardTitle
        id="checkout-preview-title"
        title="What customers will see at checkout"
        hint="Updates as you type. Save to make it live."
      />
      <div className="mt-4 space-y-3">
        {nothingOn ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-sm text-muted-foreground">
            No payment mode is on, so customers can&apos;t place orders. Turn on at least one.
          </p>
        ) : null}

        {values.acceptCash ? (
          <PreviewOption icon={Banknote} title="Cash">
            <p className="text-sm text-muted-foreground">
              Pay at the shop on pickup, or cash on delivery.
            </p>
          </PreviewOption>
        ) : null}

        {values.acceptUpi ? (
          <PreviewOption icon={Smartphone} title="UPI">
            <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
              <div className="rounded-xl border border-slate-200 bg-white p-2">
                {qrImageUrl ? (
                  <PaymentQrImage url={qrImageUrl} alt={`UPI QR code for ${shopName}`} size={148} />
                ) : upiValid ? (
                  <QrCode
                    value={buildUpiLink({ upiId, name: upiName || shopName })}
                    size={148}
                    label={`UPI QR code for ${upiId}`}
                  />
                ) : (
                  <div className="flex size-[148px] items-center justify-center p-3 text-center text-xs text-muted-foreground">
                    Add a UPI ID or upload a QR to show it here
                  </div>
                )}
              </div>
              <div className="min-w-0 text-sm">
                {upiId ? (
                  <>
                    <p className="text-muted-foreground">Pay to UPI ID</p>
                    <p className="font-mono font-semibold break-all text-foreground">{upiId}</p>
                  </>
                ) : null}
                {upiName ? <p className="mt-1 text-foreground">{upiName}</p> : null}
                <p className="mt-2 text-xs text-muted-foreground">
                  Customers scan with any UPI app, pay the order total and can enter the UPI
                  transaction ID. You confirm the payment.
                </p>
                {!qrImageUrl && upiValid ? (
                  <StatusBadge tone="info" className="mt-2">
                    QR made from your UPI ID
                  </StatusBadge>
                ) : null}
              </div>
            </div>
          </PreviewOption>
        ) : null}

        {values.acceptBankTransfer ? (
          <PreviewOption icon={Building2} title="Bank transfer">
            {hasBank ? (
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                <dt className="text-muted-foreground">Name</dt>
                <dd className="font-medium break-words">{bank.accountName}</dd>
                <dt className="text-muted-foreground">Account</dt>
                <dd className="font-mono font-medium break-all">
                  {bank.accountNumber.replace(/[\s-]/g, "")}
                </dd>
                <dt className="text-muted-foreground">IFSC</dt>
                <dd className="font-mono font-medium">{ifsc}</dd>
                <dt className="text-muted-foreground">Bank</dt>
                <dd className="font-medium break-words">
                  {[bank.bankName, bank.branch].filter((part) => part.trim()).join(", ")}
                </dd>
              </dl>
            ) : (
              <p className="text-sm text-muted-foreground">
                Add your bank account to show it here.
              </p>
            )}
            <p className="mt-2 text-xs text-muted-foreground">
              Shown only to signed-in customers placing an order.
            </p>
          </PreviewOption>
        ) : null}
      </div>
      <p className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Eye aria-hidden="true" className="size-3.5" />
        Preview only. Customers can always pay you in person too.
      </p>
    </DashCard>
  );
}

function PreviewOption({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof Banknote;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-label={`${title} payment preview`}
      className="rounded-xl border border-slate-200 bg-white p-4"
    >
      <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
        <span className="flex size-7 items-center justify-center rounded-lg bg-accent text-primary-dark">
          <Icon aria-hidden="true" className="size-4" />
        </span>
        {title}
      </p>
      {children}
    </section>
  );
}
