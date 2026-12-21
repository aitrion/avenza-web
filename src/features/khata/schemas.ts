import { z } from "zod";

import { paymentMethodSchema, type PaymentMethod } from "@/features/billing/schemas";
import { rupeesToPaise } from "@/lib/format/money";
import { isoDateSchema } from "@/validations/common";

/* Khata (M4 contract): per shop, per shop-customer credit ledger. */

function nullable<T extends z.ZodType>(schema: T) {
  return schema.nullish().transform((value) => value ?? null);
}

export const KHATA_ENTRY_TYPES = ["debit", "payment", "reversal"] as const;
export const khataEntryTypeSchema = z.enum(KHATA_ENTRY_TYPES);
export type KhataEntryType = z.infer<typeof khataEntryTypeSchema>;

export const khataEntrySchema = z.object({
  id: z.string().min(1),
  shopCustomerId: z.string(),
  type: z.union([khataEntryTypeSchema, z.string()]),
  amountPaise: z.number().int(),
  method: nullable(z.string()),
  billId: nullable(z.string()),
  invoiceNumber: nullable(z.string()),
  note: nullable(z.string()),
  entryDate: z.string(),
  createdBy: z.object({ name: z.string() }),
  balanceAfterPaise: z.number().int(),
  reversedEntryId: nullable(z.string()),
  createdAt: z.string(),
});
export type KhataEntry = z.infer<typeof khataEntrySchema>;

export const khataAccountSchema = z.object({
  shopCustomerId: z.string().min(1),
  customerName: z.string(),
  phone: nullable(z.string()),
  /** > 0: the customer owes the shop. */
  balancePaise: z.number().int(),
  totalDebitPaise: z.number().int(),
  totalPaidPaise: z.number().int(),
  lastEntryAt: nullable(z.string()),
});
export type KhataAccount = z.infer<typeof khataAccountSchema>;

export const khataListSummarySchema = z.object({
  totalPendingPaise: z.number().int(),
  customersWithDue: z.number().int(),
});

export const khataSummarySchema = khataListSummarySchema.extend({
  collectedThisMonthPaise: z.number().int(),
});
export type KhataSummary = z.infer<typeof khataSummarySchema>;

export const customerKhataSchema = z.object({
  account: khataAccountSchema,
  entries: z.array(khataEntrySchema),
});
export type CustomerKhata = z.infer<typeof customerKhataSchema>;

/* List parameters (GET /shops/{shopId}/khata). */

export const KHATA_SORTS = ["-balance", "name", "-lastEntryAt"] as const;
export type KhataSort = (typeof KHATA_SORTS)[number];
export const KHATA_SORT_LABELS: Record<KhataSort, string> = {
  "-balance": "Highest balance",
  name: "Name (A–Z)",
  "-lastEntryAt": "Recent activity",
};

export const KHATA_PENDING_FILTERS = ["pending", "all"] as const;
export type KhataPendingFilter = (typeof KHATA_PENDING_FILTERS)[number];

export interface KhataListParams {
  q: string;
  show: KhataPendingFilter;
  sort: KhataSort;
  page: number;
  pageSize: number;
}

/* Request bodies. */

export interface KhataPaymentBody {
  amountPaise: number;
  method: PaymentMethod;
  note?: string;
  entryDate?: string;
  billId?: string;
}

export interface KhataDebitBody {
  amountPaise: number;
  note: string;
  entryDate?: string;
}

export interface ReverseEntryBody {
  reason: string;
}

/* Forms. Money is typed in rupees and leaves the schema as paise. */

const positiveMoney = z
  .string()
  .trim()
  .min(1, "Enter the amount.")
  .refine((value) => rupeesToPaise(value) !== null, "Enter an amount like 500 or 499.50.")
  .transform((value) => rupeesToPaise(value) ?? 0)
  .refine((paise) => paise > 0, "The amount must be more than ₹0.");

const entryDate = z
  .string()
  .refine((value) => value === "" || isoDateSchema.safeParse(value).success, "Pick a valid date.");

export function khataPaymentFormSchema(maxPaise: number | null) {
  return z.object({
    amount: positiveMoney.refine(
      (paise) => maxPaise === null || paise <= maxPaise,
      "The payment can't be more than the amount due.",
    ),
    method: paymentMethodSchema,
    note: z.string().trim().max(300, "Use at most 300 characters."),
    entryDate,
    billId: z.string(),
  });
}
export type KhataPaymentFormInput = z.input<ReturnType<typeof khataPaymentFormSchema>>;
export type KhataPaymentFormOutput = z.output<ReturnType<typeof khataPaymentFormSchema>>;

/** Leaves out blank fields and today's date (the server's default). */
export function toKhataPaymentBody(
  values: KhataPaymentFormOutput,
  today: string,
): KhataPaymentBody {
  return {
    amountPaise: values.amount,
    method: values.method,
    ...(values.note ? { note: values.note } : {}),
    ...(values.entryDate && values.entryDate !== today ? { entryDate: values.entryDate } : {}),
    ...(values.billId ? { billId: values.billId } : {}),
  };
}

export const khataDebitFormSchema = z.object({
  amount: positiveMoney,
  note: z
    .string()
    .trim()
    .min(3, "Say what the credit is for (at least 3 characters).")
    .max(300, "Use at most 300 characters."),
  entryDate,
});
export type KhataDebitFormInput = z.input<typeof khataDebitFormSchema>;
export type KhataDebitFormOutput = z.output<typeof khataDebitFormSchema>;

export function toKhataDebitBody(values: KhataDebitFormOutput, today: string): KhataDebitBody {
  return {
    amountPaise: values.amount,
    note: values.note,
    ...(values.entryDate && values.entryDate !== today ? { entryDate: values.entryDate } : {}),
  };
}

export const reverseEntryFormSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Say why the entry is reversed (at least 3 characters).")
    .max(300, "Use at most 300 characters."),
});
export type ReverseEntryFormValues = z.infer<typeof reverseEntryFormSchema>;

/* Ledger helpers. */

export const KHATA_ENTRY_LABELS: Record<KhataEntryType, string> = {
  debit: "Credit given",
  payment: "Payment",
  reversal: "Reversal",
};

export function khataEntryLabel(entry: Pick<KhataEntry, "type" | "billId">): string {
  if (entry.type === "debit") return entry.billId ? "Bill due" : "Credit given";
  return KHATA_ENTRY_LABELS[entry.type as KhataEntryType] ?? entry.type;
}

/**
 * Only manual debits and payments can be reversed (bill dues are reversed by
 * cancelling the bill), and only once.
 */
export function canReverseEntry(entry: KhataEntry, reversedIds: ReadonlySet<string>): boolean {
  if (reversedIds.has(entry.id)) return false;
  if (entry.type === "payment") return true;
  return entry.type === "debit" && entry.billId === null;
}

/** IDs of entries that a reversal in `entries` points at. */
export function reversedEntryIds(entries: readonly KhataEntry[]): Set<string> {
  return new Set(
    entries.flatMap((entry) => (entry.reversedEntryId ? [entry.reversedEntryId] : [])),
  );
}

/**
 * Which column an entry's amount belongs in: "debit" raises the balance,
 * "payment" lowers it. A reversal undoes its original (reversing a payment
 * raises the balance); when the original isn't on this page, the balance
 * change against the next older entry decides.
 */
export function entryDirection(
  entry: KhataEntry,
  byId: ReadonlyMap<string, KhataEntry>,
  olderBalancePaise: number | undefined,
): "debit" | "payment" {
  if (entry.type === "debit") return "debit";
  if (entry.type === "payment") return "payment";
  const original = entry.reversedEntryId ? byId.get(entry.reversedEntryId) : undefined;
  if (original) return original.type === "payment" ? "debit" : "payment";
  if (olderBalancePaise !== undefined) {
    return entry.balanceAfterPaise >= olderBalancePaise ? "debit" : "payment";
  }
  return "payment";
}
