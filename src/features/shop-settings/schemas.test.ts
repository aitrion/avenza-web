import { makeShop } from "@/test/shop-fixtures";

import { validateQrFile } from "./qr-file";
import {
  invoiceSettingsFormSchema,
  makePaymentSettingsFormSchema,
  maskAccountNumber,
  paymentToForm,
  taxSettingsFormSchema,
  taxToForm,
  toInvoiceBody,
  toPaymentBody,
  toTaxBody,
  type PaymentSettingsFormInput,
} from "./schemas";

const EMPTY_BANK = {
  accountName: "",
  accountNumber: "",
  confirmAccountNumber: "",
  ifsc: "",
  bankName: "",
  branch: "",
};

function payment(overrides: Partial<PaymentSettingsFormInput> = {}): PaymentSettingsFormInput {
  return {
    acceptCash: true,
    acceptUpi: false,
    acceptBankTransfer: false,
    upiId: "",
    upiName: "",
    bank: { ...EMPTY_BANK },
    ...overrides,
  };
}

function paymentErrors(values: PaymentSettingsFormInput, hasQrImage = false) {
  const result = makePaymentSettingsFormSchema(hasQrImage).safeParse(values);
  return result.success
    ? {}
    : Object.fromEntries(result.error.issues.map((issue) => [issue.path.join("."), issue.message]));
}

describe("tax settings", () => {
  it("needs a GSTIN when GST registered and converts the rate to bps", () => {
    const form = { gstRegistered: true, gstin: "", pricesIncludeTax: true, defaultTaxRate: "18" };
    expect(taxSettingsFormSchema.safeParse(form).success).toBe(false);
    const values = taxSettingsFormSchema.parse({ ...form, gstin: "27abcde1234f1z5" });
    expect(toTaxBody(values)).toEqual({
      gstRegistered: true,
      gstin: "27ABCDE1234F1Z5",
      pricesIncludeTax: true,
      defaultTaxRateBps: 1800,
    });
    expect(
      toTaxBody(
        taxSettingsFormSchema.parse({ ...form, gstRegistered: false, defaultTaxRate: "5" }),
      ),
    ).toMatchObject({ gstin: null, defaultTaxRateBps: 500 });
  });

  it("reads the shop's rate back as a percent", () => {
    expect(taxToForm(makeShop()).defaultTaxRate).toBe("18");
  });
});

describe("invoice settings", () => {
  it("upper-cases the prefix and clears empty notes with null", () => {
    const values = invoiceSettingsFormSchema.parse({
      prefix: " sgs ",
      footerNote: "",
      termsText: "No returns",
      showGstBreakup: true,
    });
    expect(toInvoiceBody(values)).toEqual({
      prefix: "SGS",
      footerNote: null,
      termsText: "No returns",
      showGstBreakup: true,
    });
    expect(
      invoiceSettingsFormSchema.safeParse({
        prefix: "IN V",
        footerNote: "",
        termsText: "",
        showGstBreakup: true,
      }).success,
    ).toBe(false);
  });
});

describe("payment settings", () => {
  it("validates the UPI ID format and requires one (or a QR image) for UPI", () => {
    expect(paymentErrors(payment({ upiId: "not-an-id" }))).toEqual({
      upiId: "Enter a UPI ID like shopname@okaxis.",
    });
    expect(paymentErrors(payment({ acceptUpi: true }))).toEqual({
      upiId: "Add a UPI ID or upload a QR code to accept UPI.",
    });
    expect(paymentErrors(payment({ acceptUpi: true }), true)).toEqual({});
    expect(paymentErrors(payment({ acceptUpi: true, upiId: "sharma@okaxis" }))).toEqual({});
  });

  it("validates bank details when any are filled, and requires them for bank transfer", () => {
    expect(paymentErrors(payment({ acceptBankTransfer: true }))).toHaveProperty("bank.accountName");
    expect(
      paymentErrors(
        payment({
          bank: { ...EMPTY_BANK, accountName: "Sharma Store", accountNumber: "12345" },
        }),
      ),
    ).toEqual({
      "bank.accountNumber": "Enter the account number (9 to 18 digits).",
      "bank.ifsc": "Enter an 11-character IFSC, e.g. HDFC0001234.",
      "bank.bankName": "Enter the bank's name.",
    });
    expect(
      paymentErrors(
        payment({
          bank: {
            accountName: "Sharma Store",
            accountNumber: "123456789012",
            confirmAccountNumber: "123456789013",
            ifsc: "hdfc0001234",
            bankName: "HDFC Bank",
            branch: "",
          },
        }),
      ),
    ).toEqual({ "bank.confirmAccountNumber": "The account numbers don't match." });
  });

  it("builds the PATCH body: trimmed, upper-cased IFSC, nulls for cleared fields", () => {
    const values = makePaymentSettingsFormSchema(false).parse(
      payment({
        acceptUpi: true,
        acceptBankTransfer: true,
        upiId: " sharma@okaxis ",
        bank: {
          accountName: "Sharma Store",
          accountNumber: "1234 5678 9012",
          confirmAccountNumber: "123456789012",
          ifsc: "hdfc0001234",
          bankName: "HDFC Bank",
          branch: "",
        },
      }),
    );
    expect(toPaymentBody(values)).toEqual({
      acceptCash: true,
      acceptUpi: true,
      acceptBankTransfer: true,
      upiId: "sharma@okaxis",
      upiName: null,
      bank: {
        accountName: "Sharma Store",
        accountNumber: "123456789012",
        ifsc: "HDFC0001234",
        bankName: "HDFC Bank",
        branch: null,
      },
    });
    expect(toPaymentBody(makePaymentSettingsFormSchema(false).parse(payment())).bank).toBeNull();
  });

  it("prefills the confirm field from the saved account", () => {
    const shop = makeShop();
    shop.settings.payment.bank = {
      accountName: "A",
      accountNumber: "123456789",
      ifsc: "HDFC0001234",
      bankName: "HDFC",
      branch: null,
    };
    expect(paymentToForm(shop).bank).toMatchObject({
      accountNumber: "123456789",
      confirmAccountNumber: "123456789",
      branch: "",
    });
    expect(maskAccountNumber("123456789012")).toBe("••••••••9012");
  });
});

describe("validateQrFile", () => {
  it("accepts PNG, JPEG and WebP up to 300 KB", () => {
    expect(validateQrFile({ type: "image/png", size: 300 * 1024 })).toBeNull();
    expect(validateQrFile({ type: "image/webp", size: 10 })).toBeNull();
    expect(validateQrFile({ type: "image/gif", size: 10 })).toBe(
      "Choose a PNG, JPEG or WebP image.",
    );
    expect(validateQrFile({ type: "image/jpeg", size: 300 * 1024 + 1 })).toMatch(/300 KB or less/);
  });
});
