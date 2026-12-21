/**
 * Amounts in words for invoices, in the Indian numbering system (thousand,
 * lakh, crore): 1,25,000 → "One Lakh Twenty-Five Thousand". Formatting only;
 * the amount is the server's grand total in paise.
 */

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function belowHundred(n: number): string {
  if (n < 20) return ONES[n] ?? "";
  const ten = TENS[Math.floor(n / 10)] ?? "";
  const one = ONES[n % 10] ?? "";
  return one ? `${ten}-${one}` : ten;
}

function belowThousand(n: number): string {
  const parts: string[] = [];
  if (n >= 100) parts.push(`${ONES[Math.floor(n / 100)]} Hundred`);
  if (n % 100) parts.push(belowHundred(n % 100));
  return parts.join(" ");
}

/** A whole number in words, Indian system. 0 → "Zero". Crores repeat for very large numbers. */
export function numberInWords(value: number): string {
  const n = Math.floor(Math.abs(value));
  if (n === 0) return "Zero";
  const parts: string[] = [];
  const crore = Math.floor(n / 1_00_00_000);
  if (crore) parts.push(`${numberInWords(crore)} Crore`);
  let rest = n % 1_00_00_000;
  const lakh = Math.floor(rest / 1_00_000);
  if (lakh) parts.push(`${belowHundred(lakh)} Lakh`);
  rest %= 1_00_000;
  const thousand = Math.floor(rest / 1000);
  if (thousand) parts.push(`${belowHundred(thousand)} Thousand`);
  rest %= 1000;
  if (rest) parts.push(belowThousand(rest));
  return parts.join(" ");
}

/** 12550 paise → "Rupees One Hundred Twenty-Five and Fifty Paise Only". */
export function amountInWords(paise: number): string {
  if (!Number.isSafeInteger(paise)) {
    throw new RangeError(`Money must be an integer number of paise: received ${paise}`);
  }
  const abs = Math.abs(paise);
  const rupees = Math.floor(abs / 100);
  const rest = abs % 100;
  const sign = paise < 0 ? "Minus " : "";
  if (rupees === 0 && rest > 0) return `${sign}${numberInWords(rest)} Paise Only`;
  const words = `${sign}Rupees ${numberInWords(rupees)}`;
  return rest > 0 ? `${words} and ${numberInWords(rest)} Paise Only` : `${words} Only`;
}
