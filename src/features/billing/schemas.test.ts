import { makeBill, makeBillSummary, makeShopCustomer, previewFor } from "@/test/billing-fixtures";

import {
  billPreviewSchema,
  billSchema,
  billSummarySchema,
  cancelBillFormSchema,
  expiryLabel,
  invoiceFileName,
  paymentMethodLabel,
  quantityLabel,
} from "./schemas";
import { billShareText, billWhatsAppLink, toWhatsAppNumber } from "./share";

describe("bill schemas", () => {
  it("parses a bill and keeps unknown enum values as strings", () => {
    const bill = billSchema.parse({
      ...makeBill(),
      payment: { ...makeBill().payment, method: "wallet" },
      extra: "dropped",
    });
    expect(bill.invoiceNumber).toBe("INV/2026-27/00042");
    expect(bill.payment.method).toBe("wallet");
    expect(bill).not.toHaveProperty("extra");
  });

  it("accepts missing nullable fields as null (Go omitempty)", () => {
    const { notes: _notes, cancelReason: _reason, orderId: _order, ...rest } = makeBill();
    const bill = billSchema.parse(rest);
    expect(bill.notes).toBeNull();
    expect(bill.cancelReason).toBeNull();
    expect(bill.orderId).toBeNull();
  });

  it("parses a preview without an invoice number, id or seller", () => {
    const preview = billPreviewSchema.parse({
      ...previewFor({
        items: [{ productId: "p1", quantity: 2 }],
        payment: { method: "cash", paidPaise: 0 },
      }),
      invoiceNumber: null,
      taxBreakdown: undefined,
    });
    expect(preview.totals.grandTotalPaise).toBe(5000);
    expect(preview.taxBreakdown).toEqual([]);
  });

  it("parses a bill summary", () => {
    expect(billSummarySchema.parse(makeBillSummary()).customer.name).toBe("Meena Gupta");
  });

  it("requires a cancel reason", () => {
    expect(cancelBillFormSchema.safeParse({ reason: " " }).success).toBe(false);
    expect(cancelBillFormSchema.parse({ reason: "  Wrong items  " }).reason).toBe("Wrong items");
  });
});

describe("invoice formatting", () => {
  it("turns an invoice number into a safe PDF file name", () => {
    expect(invoiceFileName("INV/2026-27/00042")).toBe("Invoice-INV-2026-27-00042.pdf");
    expect(invoiceFileName("A B/ C")).toBe("Invoice-A-B-C.pdf");
    expect(invoiceFileName(null)).toBe("Invoice-draft.pdf");
  });

  it("prints expiry as MM/YY and quantity with free units", () => {
    expect(expiryLabel("2027-03")).toBe("03/27");
    expect(expiryLabel(null)).toBe("");
    expect(quantityLabel(10, 2)).toBe("10+2");
    expect(quantityLabel(3, 0)).toBe("3");
  });

  it("labels payment methods, tolerating new ones", () => {
    expect(paymentMethodLabel("upi")).toBe("UPI");
    expect(paymentMethodLabel("wallet")).toBe("wallet");
    expect(paymentMethodLabel(null)).toBe("—");
  });
});

describe("WhatsApp share", () => {
  it("normalises Indian numbers to digits with 91", () => {
    expect(toWhatsAppNumber("+919811122233")).toBe("919811122233");
    expect(toWhatsAppNumber("98111 22233")).toBe("919811122233");
    expect(toWhatsAppNumber("123")).toBeNull();
    expect(toWhatsAppNumber(null)).toBeNull();
  });

  it("links to the customer's chat with a summary of the server's figures", () => {
    const bill = makeBill({
      payment: {
        method: "cash",
        paidPaise: 3000,
        duePaise: 2000,
        status: "partial",
        reference: null,
      },
    });
    const link = billWhatsAppLink(bill);
    expect(link.startsWith("https://wa.me/919811122233?text=")).toBe(true);
    const text = decodeURIComponent(link.split("text=")[1] ?? "");
    expect(text).toContain("Invoice INV/2026-27/00042 from Sharma General Store");
    expect(text).toContain("Total: ₹50.00");
    expect(text).toContain("Due: ₹20.00");
  });

  it("opens the contact picker without a phone and mentions cancellation", () => {
    const bill = makeBill({
      status: "cancelled",
      customer: { ...makeBill().customer, phone: null },
    });
    expect(billWhatsAppLink(bill).startsWith("https://wa.me/?text=")).toBe(true);
    expect(billShareText(bill)).toContain("cancelled");
  });

  it("uses customer fixtures consistently", () => {
    expect(makeShopCustomer().phone).toBe(makeBill().customer.phone);
  });
});
