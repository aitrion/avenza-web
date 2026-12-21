/**
 * Money arrives from the API as integer paise (`pricePaise: 4999`). These helpers
 * format it for display only: the client never calculates authoritative prices,
 * taxes or totals.
 */
const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatPaise(paise: number): string {
  if (!Number.isSafeInteger(paise)) {
    throw new RangeError(`Money must be an integer number of paise: received ${paise}`);
  }
  return inrFormatter.format(paise / 100);
}

/* -------------------------------------------------------------------------- */
/* Rupee inputs. Forms take rupees ("120.50"); the API takes integer paise.   */
/* The conversion is string-based so a float never reaches a payload.         */
/* -------------------------------------------------------------------------- */

const RUPEES_INPUT = /^(\d{1,9})(?:\.(\d{0,2}))?$/;

/**
 * "120.5" → 12050, "1,250" → 125000, "0.05" → 5. Returns null for anything that
 * isn't a non-negative amount with at most two decimals (or exceeds ₹99,99,99,999.99).
 */
export function rupeesToPaise(input: string): number | null {
  const match = RUPEES_INPUT.exec(input.trim().replace(/,/g, ""));
  if (!match) return null;
  const rupees = Number(match[1]);
  const paise = Number((match[2] ?? "").padEnd(2, "0"));
  return rupees * 100 + paise;
}

/** 12050 → "120.50", 12000 → "120": the value a rupee input starts with. */
export function paiseToRupeesInput(paise: number): string {
  if (!Number.isSafeInteger(paise)) return "";
  const sign = paise < 0 ? "-" : "";
  const abs = Math.abs(paise);
  const rupees = Math.floor(abs / 100);
  const rest = abs % 100;
  return rest === 0 ? `${sign}${rupees}` : `${sign}${rupees}.${String(rest).padStart(2, "0")}`;
}
