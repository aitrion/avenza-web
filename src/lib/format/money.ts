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
