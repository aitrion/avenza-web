import { formatIsoDate } from "@/lib/format/date";
import { formatPaise } from "@/lib/format/money";

import type { Bill } from "./schemas";

/** "+919812345678" or "9812345678" → "919812345678" (wa.me wants digits with the country code). */
export function toWhatsAppNumber(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (/^[6-9]\d{9}$/.test(digits)) return `91${digits}`;
  return digits.length >= 8 ? digits : null;
}

/** A short text summary of the bill for WhatsApp, from the server's figures. */
export function billShareText(bill: Bill): string {
  const lines = [
    `Invoice ${bill.invoiceNumber} from ${bill.seller.name}`,
    `Date: ${formatIsoDate(bill.billDate)}`,
    `Items: ${bill.items.length} · Total: ${formatPaise(bill.totals.grandTotalPaise)}`,
  ];
  if (bill.status === "cancelled") {
    lines.push("This bill has been cancelled.");
  } else if (bill.payment.duePaise > 0) {
    lines.push(
      `Paid: ${formatPaise(bill.payment.paidPaise)} · Due: ${formatPaise(bill.payment.duePaise)}`,
    );
  } else {
    lines.push("Paid in full. Thank you!");
  }
  return lines.join("\n");
}

/** wa.me link to the customer's chat (or the contact picker when there is no phone). */
export function billWhatsAppLink(bill: Bill): string {
  const number = toWhatsAppNumber(bill.customer.phone);
  const text = encodeURIComponent(billShareText(bill));
  return number ? `https://wa.me/${number}?text=${text}` : `https://wa.me/?text=${text}`;
}
