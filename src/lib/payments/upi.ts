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

/** 12550 → "125.50": integer arithmetic, no floats. */
export function upiAmount(paise: number): string {
  const whole = Math.trunc(Math.abs(paise) / 100);
  const rest = Math.abs(paise) % 100;
  return `${paise < 0 ? "-" : ""}${whole}.${String(rest).padStart(2, "0")}`;
}

/**
 * `upi://pay?pa=…&pn=…&am=…&cu=INR&tn=…`. Values are percent-encoded, so the
 * link (and the QR made from it) is plain ASCII. The amount is the server's
 * total formatted to rupees, never computed here.
 */
export function buildUpiLink({ upiId, name, amountPaise, note }: UpiLinkParams): string {
  // A valid UPI ID only has URL-safe characters; "@" stays literal because some
  // UPI apps don't decode "%40" in `pa`.
  const payee = UPI_ID_PATTERN.test(upiId) ? upiId : encodeURIComponent(upiId);
  const parts = [`pa=${payee}`];
  if (name) parts.push(`pn=${encodeURIComponent(name)}`);
  if (amountPaise !== undefined) parts.push(`am=${upiAmount(amountPaise)}`);
  parts.push("cu=INR");
  if (note) parts.push(`tn=${encodeURIComponent(note)}`);
  return `upi://pay?${parts.join("&")}`;
}
