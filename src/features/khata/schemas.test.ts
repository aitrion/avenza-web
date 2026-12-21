import { makeKhataEntry } from "@/test/billing-fixtures";

import {
  canReverseEntry,
  customerKhataSchema,
  entryDirection,
  khataDebitFormSchema,
  khataEntryLabel,
  khataPaymentFormSchema,
  khataSummarySchema,
  reversedEntryIds,
  toKhataDebitBody,
  toKhataPaymentBody,
} from "./schemas";

const TODAY = "2026-12-21";

describe("khata schemas", () => {
  it("parses a customer ledger and the summary", () => {
    const parsed = customerKhataSchema.parse({
      account: {
        shopCustomerId: "c1",
        customerName: "Meena",
        phone: null,
        balancePaise: 100,
        totalDebitPaise: 300,
        totalPaidPaise: 200,
        lastEntryAt: null,
      },
      entries: [makeKhataEntry({ type: "adjustment" })],
    });
    expect(parsed.entries[0]?.type).toBe("adjustment");
    expect(
      khataSummarySchema.parse({
        totalPendingPaise: 1,
        customersWithDue: 1,
        collectedThisMonthPaise: 2,
      }).collectedThisMonthPaise,
    ).toBe(2);
  });

  it("converts the payment form to paise and leaves out today's date", () => {
    const values = khataPaymentFormSchema(null).parse({
      amount: "1,250.50",
      method: "upi",
      note: "",
      entryDate: TODAY,
      billId: "b1",
    });
    expect(toKhataPaymentBody(values, TODAY)).toEqual({
      amountPaise: 125050,
      method: "upi",
      billId: "b1",
    });
  });

  it("caps a payment at the amount due and rejects zero", () => {
    const schema = khataPaymentFormSchema(10000);
    const base = { method: "cash", note: "", entryDate: "", billId: "" } as const;
    expect(schema.safeParse({ ...base, amount: "100.01" }).success).toBe(false);
    expect(schema.safeParse({ ...base, amount: "0" }).success).toBe(false);
    expect(schema.safeParse({ ...base, amount: "100" }).success).toBe(true);
  });

  it("requires a note for manual credit and keeps a past date", () => {
    expect(khataDebitFormSchema.safeParse({ amount: "50", note: "", entryDate: "" }).success).toBe(
      false,
    );
    const values = khataDebitFormSchema.parse({
      amount: "50",
      note: "Rice",
      entryDate: "2026-12-01",
    });
    expect(toKhataDebitBody(values, TODAY)).toEqual({
      amountPaise: 5000,
      note: "Rice",
      entryDate: "2026-12-01",
    });
  });
});

describe("ledger helpers", () => {
  const payment = makeKhataEntry({ id: "e1", type: "payment" });
  const billDebit = makeKhataEntry({ id: "e2", type: "debit", billId: "b1" });
  const manualDebit = makeKhataEntry({ id: "e3", type: "debit" });
  const reversal = makeKhataEntry({ id: "e4", type: "reversal", reversedEntryId: "e1" });

  it("labels entries", () => {
    expect(khataEntryLabel(billDebit)).toBe("Bill due");
    expect(khataEntryLabel(manualDebit)).toBe("Credit given");
    expect(khataEntryLabel(reversal)).toBe("Reversal");
  });

  it("allows reversing manual debits and payments once, never bill dues", () => {
    const reversed = reversedEntryIds([reversal, payment, billDebit, manualDebit]);
    expect(canReverseEntry(payment, reversed)).toBe(false);
    expect(canReverseEntry(billDebit, reversed)).toBe(false);
    expect(canReverseEntry(manualDebit, reversed)).toBe(true);
    expect(canReverseEntry(reversal, reversed)).toBe(false);
  });

  it("shows a payment reversal as raising the balance", () => {
    const byId = new Map([payment, reversal].map((entry) => [entry.id, entry]));
    expect(entryDirection(reversal, byId, undefined)).toBe("debit");
    const orphan = makeKhataEntry({ type: "reversal", balanceAfterPaise: 100 });
    expect(entryDirection(orphan, new Map(), 300)).toBe("payment");
  });
});
