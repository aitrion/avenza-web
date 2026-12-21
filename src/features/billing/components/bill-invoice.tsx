import { QrCode } from "@/components/data/qr-code";
import type { Address, BankDetails } from "@/features/shops/schemas";
import { formatBps } from "@/lib/constants/gst";
import { amountInWords } from "@/lib/format/amount-in-words";
import { formatDateTime, formatIsoDate } from "@/lib/format/date";
import { formatPaise } from "@/lib/format/money";
import { buildUpiLink } from "@/lib/payments/upi";
import { cn } from "@/lib/utils";

import {
  expiryLabel,
  isCancelled,
  PAYMENT_STATUS_LABELS,
  paymentMethodLabel,
  quantityLabel,
  type Bill,
  type PaymentStatus,
} from "../schemas";

/** The shop's current payment details, printed so a customer can settle a due. */
export interface InvoicePaymentDetails {
  upiId: string | null;
  upiName: string | null;
  bank: BankDetails | null;
}

interface BillInvoiceProps {
  bill: Bill;
  paymentDetails?: InvoicePaymentDetails | null;
  /** "pdf" is the bare A4 copy captured for the downloadable PDF. */
  variant?: "screen" | "pdf";
  className?: string;
}

/**
 * A printed computer bill's typeface. These fonts ship with every computer and
 * phone, so nothing is downloaded and the PDF capture always has them.
 */
const INVOICE_FONT = '"Times New Roman", Times, "Liberation Serif", "Noto Serif", Georgia, serif';

export function formatAddress(address: Address): string {
  const place = [address.city, address.district !== address.city ? address.district : null]
    .filter(Boolean)
    .join(", ");
  return [
    address.line1,
    address.line2,
    place,
    [address.state, address.pinCode].filter(Boolean).join(" - "),
  ]
    .filter(Boolean)
    .join(", ");
}

function money(paise: number): string {
  return formatPaise(paise);
}

/**
 * The A4 invoice (jai-mata-di BillPreview layout), rendered only from the
 * server's bill: seller snapshot, items with HSN/batch/expiry, the GST breakup
 * when the shop shows it, totals with round-off, amount in words, payment
 * status and, for a due, a UPI QR for exactly the due amount. The layout follows
 * the invoice's own width (container queries), so a copy on a phone reads like
 * the printed page, and print/PDF always get the full table.
 */
export function BillInvoice({
  bill,
  paymentDetails,
  variant = "screen",
  className,
}: BillInvoiceProps) {
  const pdf = variant === "pdf";
  const { seller, customer, totals, payment } = bill;
  const cancelled = isCancelled(bill);
  const showBatch = bill.items.some((item) => item.batchNo || item.expiryDate);
  const showDiscount = bill.items.some((item) => item.discountPaise > 0);
  const showGstBreakup =
    seller.invoice.showGstBreakup && totals.taxPaise > 0 && bill.taxBreakdown.length > 0;
  const showTax = totals.taxPaise > 0;
  const due = payment.duePaise;
  const upiId = paymentDetails?.upiId ?? null;
  const showUpiQr = !cancelled && due > 0 && Boolean(upiId);
  const bank = paymentDetails?.bank ?? null;
  const totalQty = bill.items.reduce((sum, item) => sum + item.quantity, 0);
  const totalFree = bill.items.reduce((sum, item) => sum + item.freeQuantity, 0);
  const terms = (seller.invoice.termsText ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const statusLabel = PAYMENT_STATUS_LABELS[payment.status as PaymentStatus] ?? payment.status;

  return (
    <article
      aria-label={`Invoice ${bill.invoiceNumber}`}
      data-invoice
      style={{ fontFamily: INVOICE_FONT }}
      className={cn(
        "@container relative w-full overflow-hidden bg-white text-slate-900",
        !pdf &&
          "mx-auto max-w-4xl rounded-2xl border border-slate-200 shadow-xl shadow-slate-900/5 print:max-w-none print:rounded-none print:border-0 print:shadow-none",
        className,
      )}
    >
      <div className="h-1 bg-linear-to-r from-primary to-brand-secondary" />

      {cancelled ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-40 left-1/2 -translate-x-1/2 -rotate-12 rounded-lg border-4 border-red-600/70 px-6 py-2 text-4xl font-black tracking-[0.3em] text-red-600/70"
        >
          CANCELLED
        </div>
      ) : null}

      <div className="p-4 @min-[640px]:p-6 print:p-4">
        {/* Seller + invoice meta */}
        <header className="flex flex-col gap-3 border-b border-slate-300 pb-3 @min-[640px]:flex-row @min-[640px]:items-start @min-[640px]:justify-between print:flex-row print:justify-between">
          <div className="min-w-0">
            <p className="text-lg leading-tight font-bold @min-[640px]:text-xl">{seller.name}</p>
            <div className="mt-1 text-[11px] leading-snug text-slate-700">
              <p>{formatAddress(seller.address)}</p>
              {seller.phone || seller.email ? (
                <p>
                  {[seller.phone && `Phone ${seller.phone}`, seller.email]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              ) : null}
              {seller.gstin ? <p className="font-semibold">GSTIN: {seller.gstin}</p> : null}
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 px-3 py-2 @min-[640px]:min-w-48 @min-[640px]:text-right print:min-w-48 print:bg-transparent print:p-0 print:text-right">
            <p className="text-[11px] font-bold tracking-[0.2em] text-primary-dark uppercase">
              {seller.gstin ? "Tax invoice" : "Invoice"}
            </p>
            <p className="mt-1 text-sm font-bold">{bill.invoiceNumber}</p>
            <p className="text-xs text-slate-700">Date: {formatIsoDate(bill.billDate)}</p>
            {cancelled ? <p className="text-xs font-bold text-red-700">Status: Cancelled</p> : null}
          </div>
        </header>

        {/* Buyer + amount */}
        <section className="grid gap-3 border-b border-slate-300 py-3 @min-[640px]:grid-cols-2 print:grid-cols-2">
          <div className="text-xs leading-snug">
            <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">Bill to</p>
            <p className="mt-0.5 text-sm font-bold">{customer.name || "Walk-in customer"}</p>
            {customer.address ? (
              <p className="whitespace-pre-line text-slate-700">{customer.address}</p>
            ) : null}
            {customer.phone ? <p className="text-slate-700">Phone {customer.phone}</p> : null}
            {customer.gstin ? <p className="text-slate-700">GSTIN: {customer.gstin}</p> : null}
          </div>
          <div className="flex items-end @min-[640px]:justify-end print:justify-end">
            <div className="w-full rounded-lg border border-slate-300 px-3 py-2 @min-[640px]:w-auto @min-[640px]:min-w-48 @min-[640px]:text-right print:w-auto print:min-w-48 print:text-right">
              <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                Invoice total
              </p>
              <p className="text-lg font-bold tabular-nums">{money(totals.grandTotalPaise)}</p>
              <p className="text-[11px] text-slate-600">
                {bill.items.length} item{bill.items.length === 1 ? "" : "s"} ·{" "}
                {quantityLabel(totalQty, totalFree)} qty
              </p>
            </div>
          </div>
        </section>

        {/* Items: a table on the printed bill, the PDF and wide screens; short entries on phones. */}
        <section className="py-3" aria-label="Items">
          <table
            className={cn(
              "w-full border-collapse text-[11px]",
              pdf ? "table" : "hidden @min-[640px]:table print:table",
            )}
          >
            <thead>
              <tr className="border-y border-slate-400 bg-slate-50 text-left text-[10px] font-bold tracking-wide text-slate-700 uppercase">
                <th scope="col" className="w-6 py-1.5 pr-1 pl-1.5">
                  #
                </th>
                <th scope="col" className="py-1.5 pr-2">
                  Item
                </th>
                <th scope="col" className="py-1.5 pr-2">
                  HSN
                </th>
                {showBatch ? (
                  <>
                    <th scope="col" className="py-1.5 pr-2">
                      Batch
                    </th>
                    <th scope="col" className="py-1.5 pr-2 text-center">
                      Exp.
                    </th>
                  </>
                ) : null}
                <th scope="col" className="py-1.5 pr-2 text-center">
                  Qty{totalFree > 0 ? "+Free" : ""}
                </th>
                <th scope="col" className="py-1.5 pr-2 text-right">
                  Rate
                </th>
                {showDiscount ? (
                  <th scope="col" className="py-1.5 pr-2 text-right">
                    Disc.
                  </th>
                ) : null}
                {showTax ? (
                  <>
                    <th scope="col" className="py-1.5 pr-2 text-right">
                      Taxable
                    </th>
                    <th scope="col" className="py-1.5 pr-2 text-right">
                      GST
                    </th>
                  </>
                ) : null}
                <th scope="col" className="py-1.5 pr-1.5 text-right">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              {bill.items.map((item, index) => (
                <tr
                  key={`${item.productId}-${index}`}
                  className="border-b border-slate-200 align-top"
                >
                  <td className="py-1.5 pr-1 pl-1.5 text-slate-600">{index + 1}</td>
                  <td className="py-1.5 pr-2">
                    <span className="font-semibold">{item.name}</span>
                    {item.mrpPaise ? (
                      <span className="block text-[10px] text-slate-500">
                        MRP {money(item.mrpPaise)}
                      </span>
                    ) : null}
                  </td>
                  <td className="py-1.5 pr-2 text-slate-700">{item.hsnCode ?? "—"}</td>
                  {showBatch ? (
                    <>
                      <td className="py-1.5 pr-2 text-slate-700">{item.batchNo ?? "—"}</td>
                      <td className="py-1.5 pr-2 text-center whitespace-nowrap text-slate-700 tabular-nums">
                        {expiryLabel(item.expiryDate) || "—"}
                      </td>
                    </>
                  ) : null}
                  <td className="py-1.5 pr-2 text-center whitespace-nowrap tabular-nums">
                    {quantityLabel(item.quantity, item.freeQuantity)} {item.unit}
                  </td>
                  <td className="py-1.5 pr-2 text-right tabular-nums">
                    {money(item.unitPricePaise)}
                  </td>
                  {showDiscount ? (
                    <td className="py-1.5 pr-2 text-right text-slate-700 tabular-nums">
                      {item.discountPaise > 0 ? `−${money(item.discountPaise)}` : "—"}
                    </td>
                  ) : null}
                  {showTax ? (
                    <>
                      <td className="py-1.5 pr-2 text-right tabular-nums">
                        {money(item.taxablePaise)}
                      </td>
                      <td className="py-1.5 pr-2 text-right text-slate-700 tabular-nums">
                        {formatBps(item.taxRateBps)}
                      </td>
                    </>
                  ) : null}
                  <td className="py-1.5 pr-1.5 text-right font-semibold tabular-nums">
                    {money(item.totalPaise)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {pdf ? null : (
            <div className="text-xs @min-[640px]:hidden print:hidden">
              <p className="flex justify-between border-y border-slate-400 bg-slate-50 px-2 py-1.5 text-[10px] font-bold tracking-wide text-slate-700 uppercase">
                <span>Item</span>
                <span>Amount</span>
              </p>
              <ol>
                {bill.items.map((item, index) => {
                  const details = [
                    item.hsnCode && `HSN ${item.hsnCode}`,
                    item.batchNo && `Batch ${item.batchNo}`,
                    item.expiryDate && `Exp ${expiryLabel(item.expiryDate)}`,
                    `Qty ${quantityLabel(item.quantity, item.freeQuantity)} ${item.unit}`,
                    `Rate ${money(item.unitPricePaise)}`,
                    item.discountPaise > 0 && `Disc −${money(item.discountPaise)}`,
                    showTax && `GST ${formatBps(item.taxRateBps)}`,
                  ].filter(Boolean);
                  return (
                    <li
                      key={`${item.productId}-${index}`}
                      className="flex gap-2 border-b border-slate-200 px-2 py-1.5"
                    >
                      <span className="w-4 shrink-0 text-slate-500">{index + 1}</span>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-baseline justify-between gap-2">
                          <span className="font-semibold">{item.name}</span>
                          <span className="shrink-0 font-semibold tabular-nums">
                            {money(item.totalPaise)}
                          </span>
                        </p>
                        <p className="text-[11px] leading-snug text-slate-600">
                          {details.join(" · ")}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </section>

        {/* GST breakup */}
        {showGstBreakup ? (
          <section aria-label="GST breakup" className="pb-3" data-testid="gst-breakup">
            <p className="mb-1 text-[10px] font-bold tracking-wider text-slate-500 uppercase">
              GST breakup
            </p>
            <table className="w-full border-collapse text-[11px] @min-[640px]:w-auto @min-[640px]:min-w-[26rem] print:w-auto print:min-w-[26rem]">
              <thead>
                <tr className="border-y border-slate-400 bg-slate-50 text-[10px] font-bold tracking-wide text-slate-700 uppercase">
                  <th scope="col" className="py-1 pr-2 pl-1.5 text-left">
                    GST rate
                  </th>
                  <th scope="col" className="py-1 pr-2 text-right">
                    Taxable
                  </th>
                  <th scope="col" className="py-1 pr-2 text-right">
                    CGST
                  </th>
                  <th scope="col" className="py-1 pr-2 text-right">
                    SGST
                  </th>
                  <th scope="col" className="py-1 pr-1.5 text-right">
                    Total tax
                  </th>
                </tr>
              </thead>
              <tbody>
                {bill.taxBreakdown.map((row) => (
                  <tr key={row.rateBps} className="border-b border-slate-200">
                    <td className="py-1 pr-2 pl-1.5">{formatBps(row.rateBps)}</td>
                    <td className="py-1 pr-2 text-right tabular-nums">{money(row.taxablePaise)}</td>
                    <td className="py-1 pr-2 text-right tabular-nums">
                      {money(row.cgstPaise)}{" "}
                      <span className="text-slate-500">({formatBps(row.rateBps / 2)})</span>
                    </td>
                    <td className="py-1 pr-2 text-right tabular-nums">
                      {money(row.sgstPaise)}{" "}
                      <span className="text-slate-500">({formatBps(row.rateBps / 2)})</span>
                    </td>
                    <td className="py-1 pr-1.5 text-right font-semibold tabular-nums">
                      {money(row.taxPaise)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ) : null}

        {/* Totals */}
        <section
          aria-label="Totals"
          className="flex flex-col gap-3 @min-[640px]:flex-row @min-[640px]:items-start @min-[640px]:justify-between print:flex-row print:justify-between"
        >
          <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs @min-[640px]:max-w-[22rem] @min-[640px]:flex-1 print:max-w-[22rem] print:flex-1 print:bg-transparent print:p-0">
            <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
              Amount in words
            </p>
            <p className="mt-0.5 leading-snug font-semibold" data-testid="amount-in-words">
              {amountInWords(totals.grandTotalPaise)}
            </p>
          </div>
          <dl className="w-full space-y-1 text-xs @min-[640px]:w-64 @min-[640px]:shrink-0 print:w-64 print:shrink-0">
            <TotalRow label="Subtotal" value={money(totals.subtotalPaise)} />
            {totals.discountPaise > 0 ? (
              <TotalRow
                label={
                  bill.discount?.type === "percent"
                    ? `Discount (${formatBps(bill.discount.value)})`
                    : "Discount"
                }
                value={`−${money(totals.discountPaise)}`}
                className="text-emerald-800"
              />
            ) : null}
            {showTax ? (
              <>
                <TotalRow label="Taxable value" value={money(totals.taxablePaise)} />
                <TotalRow label="CGST" value={money(totals.cgstPaise)} />
                <TotalRow label="SGST" value={money(totals.sgstPaise)} />
              </>
            ) : null}
            {totals.roundOffPaise !== 0 ? (
              <TotalRow
                label="Round off"
                value={`${totals.roundOffPaise > 0 ? "+" : "−"}${money(Math.abs(totals.roundOffPaise))}`}
              />
            ) : null}
            <div className="flex items-baseline justify-between border-t-2 border-slate-900 pt-1.5">
              <dt className="text-sm font-bold">Grand total</dt>
              <dd className="text-base font-bold tabular-nums">{money(totals.grandTotalPaise)}</dd>
            </div>
          </dl>
        </section>

        {/* Payment */}
        <section
          aria-label="Payment"
          className="mt-3 grid gap-3 border-t border-slate-300 pt-3 text-xs @min-[640px]:grid-cols-[1fr_auto] print:grid-cols-[1fr_auto]"
        >
          <div className="space-y-1">
            <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">Payment</p>
            <p>
              <span className="font-bold">{statusLabel}</span> ·{" "}
              {paymentMethodLabel(payment.method)}
              {payment.reference ? ` · Ref ${payment.reference}` : ""}
            </p>
            <p className="tabular-nums">
              Paid {money(payment.paidPaise)}
              {due > 0 ? (
                <>
                  {" "}
                  · <span className="font-bold">Due {money(due)}</span>
                </>
              ) : null}
            </p>
            {bank ? (
              <div
                className="pt-1 text-[11px] leading-snug text-slate-700"
                data-testid="bank-details"
              >
                <p className="font-semibold text-slate-900">Bank transfer</p>
                <p>
                  {bank.accountName} · A/c {bank.accountNumber}
                </p>
                <p>
                  IFSC {bank.ifsc} · {bank.bankName}
                  {bank.branch ? `, ${bank.branch}` : ""}
                </p>
              </div>
            ) : null}
            {upiId && !showUpiQr ? (
              <p className="text-[11px] text-slate-700">UPI: {upiId}</p>
            ) : null}
          </div>
          {showUpiQr && upiId ? (
            <div
              className="flex items-center gap-3 rounded-lg border border-slate-300 p-2"
              data-testid="upi-qr"
            >
              <QrCode
                value={buildUpiLink({
                  upiId,
                  name: paymentDetails?.upiName ?? seller.name,
                  amountPaise: due,
                  note: bill.invoiceNumber,
                })}
                size={96}
                label={`UPI QR code to pay ${money(due)} to ${seller.name}`}
              />
              <div className="text-[11px] leading-snug">
                <p className="font-bold">Scan to pay {money(due)}</p>
                <p className="text-slate-700">UPI: {upiId}</p>
              </div>
            </div>
          ) : null}
        </section>

        {cancelled ? (
          <p className="mt-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800 print:bg-transparent">
            Cancelled
            {bill.cancelledAt ? ` on ${formatDateTime(bill.cancelledAt)}` : ""}
            {bill.cancelledBy ? ` by ${bill.cancelledBy.name}` : ""}
            {bill.cancelReason ? `. Reason: ${bill.cancelReason}` : ""}
          </p>
        ) : null}

        {bill.notes ? (
          <p className="mt-3 text-xs text-slate-700">
            <span className="font-semibold text-slate-900">Notes: </span>
            {bill.notes}
          </p>
        ) : null}

        {/* Footer */}
        <footer className="mt-4 grid gap-4 border-t border-slate-300 pt-3 @min-[640px]:grid-cols-2 print:grid-cols-2">
          <div>
            {terms.length > 0 ? (
              <>
                <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                  Terms &amp; conditions
                </p>
                <ul className="mt-1 list-inside list-disc text-[11px] leading-snug text-slate-700">
                  {terms.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </>
            ) : null}
            <p className="mt-2 text-[11px] text-slate-600">Created by {bill.createdBy.name}</p>
          </div>
          <div className="flex flex-col items-start @min-[640px]:items-end print:items-end">
            <p className="text-xs font-bold">For {seller.name}</p>
            <div className="mt-8 w-44 border-t border-slate-500 pt-1 text-center text-[11px] text-slate-600">
              Authorised signatory
            </div>
          </div>
        </footer>

        <p className="mt-4 text-center text-[10px] text-slate-500">
          {seller.invoice.footerNote ? `${seller.invoice.footerNote} · ` : "Thank you! · "}
          This is a computer-generated invoice.
        </p>
      </div>
    </article>
  );
}

function TotalRow({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className={cn("flex justify-between gap-3", className)}>
      <dt className="text-slate-700">{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
