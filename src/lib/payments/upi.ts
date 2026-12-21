/**
 * UPI helpers (M2 addendum). Customers pay the shop directly: the QR encodes a
 * `upi://pay` link their own UPI app opens. Formats are checked for usability;
 * the backend validates again.
 */

/** The backend's UPI ID rule: handle@provider, e.g. sharmastore@okaxis. */
export const UPI_ID_PATTERN = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;

export interface UpiLinkParams {
  /** Payee UPI ID (pa). */
  upiId: string;
  /** Payee name shown in the app (pn). */
  name?: string | null;
  /** Amount in paise; omitted lets the payer type it (am, in rupees). */
  amountPaise?: number;
  /** Transaction note, e.g. the order number (tn). */
  note?: string;
}

/**
 * `upi://pay?pa=…&pn=…&am=…&cu=INR&tn=…`. Values are percent-encoded, so the
 * link (and the QR made from it) is plain ASCII. The amount is the server's
 * total formatted to rupees, never computed here.
 */
export function buildUpiLink({ upiId, name, amountPaise, note }: UpiLinkParams): string {
  const parts = [`pa=${encodeURIComponent(upiId)}`];
  if (name) parts.push(`pn=${encodeURIComponent(name)}`);
  if (amountPaise !== undefined) parts.push(`am=${(amountPaise / 100).toFixed(2)}`);
  parts.push("cu=INR");
  if (note) parts.push(`tn=${encodeURIComponent(note)}`);
  return `upi://pay?${parts.join("&")}`;
}
