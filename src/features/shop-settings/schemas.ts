import { z } from "zod";

import {
  addressFormSchema,
  addressToBody,
  addressToForm,
  emptyToNull,
  locationFormSchema,
  locationToForm,
} from "@/features/shops/form-schemas";
import type { Address, BankDetails, Shop, ShopLocation } from "@/features/shops/schemas";
import { bpsToPercent, percentToBps } from "@/lib/constants/gst";
import { UPI_ID_PATTERN } from "@/lib/payments/upi";
import {
  optionalEmailInputSchema,
  optionalGstinInputSchema,
  optionalPhoneInputSchema,
} from "@/validations/common";

/* -------------------------------------------------------------------------- */
/* Request bodies (M2 contract and addendum, shop-scoped).                    */
/* -------------------------------------------------------------------------- */

export interface UpdateShopProfileBody {
  name?: string;
  contact?: { phone: string | null; email: string | null };
  address?: Address;
  location?: ShopLocation;
  businessType?: string | null;
}

export interface UpdateTaxSettingsBody {
  gstin?: string | null;
  gstRegistered?: boolean;
  pricesIncludeTax?: boolean;
  defaultTaxRateBps?: number;
}

export interface UpdateInvoiceSettingsBody {
  prefix?: string;
  footerNote?: string | null;
  termsText?: string | null;
  showGstBreakup?: boolean;
}

export interface UpdateMarketplaceSettingsBody {
  visible?: boolean;
  acceptsOrders?: boolean;
  acceptsRequests?: boolean;
  offersDelivery?: boolean;
}

export interface UpdatePaymentSettingsBody {
  acceptCash?: boolean;
  acceptUpi?: boolean;
  acceptBankTransfer?: boolean;
  upiId?: string | null;
  upiName?: string | null;
  /** null clears the bank details. */
  bank?: BankDetails | null;
}

export type QrContentType = "image/png" | "image/jpeg" | "image/webp";

export interface UploadQrBody {
  contentType: QrContentType;
  dataBase64: string;
}

/* -------------------------------------------------------------------------- */
/* Shop profile.                                                              */
/* -------------------------------------------------------------------------- */

export const shopProfileFormSchema = z.object({
  name: z.string().trim().min(2, "Enter the shop name.").max(120, "Use at most 120 characters."),
  contact: z.object({ phone: optionalPhoneInputSchema, email: optionalEmailInputSchema }),
  businessType: z.string().trim().max(60, "Use at most 60 characters."),
  address: addressFormSchema,
  location: locationFormSchema,
});
export type ShopProfileFormInput = z.input<typeof shopProfileFormSchema>;
export type ShopProfileFormOutput = z.output<typeof shopProfileFormSchema>;

export function profileToForm(shop: Shop): ShopProfileFormInput {
  return {
    name: shop.name,
    contact: { phone: shop.contact.phone ?? "", email: shop.contact.email ?? "" },
    businessType: shop.businessType ?? "",
    address: addressToForm(shop.address),
    location: locationToForm(shop.location),
  };
}

export function toProfileBody(values: ShopProfileFormOutput): UpdateShopProfileBody {
  return {
    name: values.name,
    contact: { phone: emptyToNull(values.contact.phone), email: emptyToNull(values.contact.email) },
    businessType: emptyToNull(values.businessType),
    address: addressToBody(values.address),
    location: values.location,
  };
}

/* -------------------------------------------------------------------------- */
/* GST and tax.                                                               */
/* -------------------------------------------------------------------------- */

export const taxSettingsFormSchema = z
  .object({
    gstRegistered: z.boolean(),
    gstin: optionalGstinInputSchema,
    pricesIncludeTax: z.boolean(),
    /** Percent as text from the select, e.g. "18". */
    defaultTaxRate: z.string().regex(/^\d+(\.\d{1,2})?$/, "Choose a GST rate."),
  })
  .refine((values) => !values.gstRegistered || values.gstin !== "", {
    path: ["gstin"],
    message: "Enter the GSTIN. It's required for a GST-registered shop.",
  });
export type TaxSettingsFormInput = z.input<typeof taxSettingsFormSchema>;
export type TaxSettingsFormOutput = z.output<typeof taxSettingsFormSchema>;

export function taxToForm(shop: Shop): TaxSettingsFormInput {
  return {
    gstRegistered: shop.settings.tax.gstRegistered,
    gstin: shop.gstin ?? "",
    pricesIncludeTax: shop.settings.tax.pricesIncludeTax,
    defaultTaxRate: String(bpsToPercent(shop.settings.tax.defaultTaxRateBps)),
  };
}

export function toTaxBody(values: TaxSettingsFormOutput): UpdateTaxSettingsBody {
  return {
    gstRegistered: values.gstRegistered,
    gstin: emptyToNull(values.gstin),
    pricesIncludeTax: values.pricesIncludeTax,
    defaultTaxRateBps: percentToBps(Number(values.defaultTaxRate)),
  };
}

/* -------------------------------------------------------------------------- */
/* Invoice.                                                                   */
/* -------------------------------------------------------------------------- */

export const invoiceSettingsFormSchema = z.object({
  prefix: z
    .string()
    .trim()
    .transform((value) => value.toUpperCase())
    .pipe(
      z
        .string()
        .min(1, "Enter a prefix, e.g. INV.")
        .max(10, "Use at most 10 characters.")
        .regex(/^[A-Z0-9][A-Z0-9-]*$/, "Use letters, numbers and - only."),
    ),
  footerNote: z.string().trim().max(200, "Use at most 200 characters."),
  termsText: z.string().trim().max(1000, "Use at most 1000 characters."),
  showGstBreakup: z.boolean(),
});
export type InvoiceSettingsFormInput = z.input<typeof invoiceSettingsFormSchema>;
export type InvoiceSettingsFormOutput = z.output<typeof invoiceSettingsFormSchema>;

export function invoiceToForm(shop: Shop): InvoiceSettingsFormInput {
  const { invoice } = shop.settings;
  return {
    prefix: invoice.prefix,
    footerNote: invoice.footerNote ?? "",
    termsText: invoice.termsText ?? "",
    showGstBreakup: invoice.showGstBreakup,
  };
}

export function toInvoiceBody(values: InvoiceSettingsFormOutput): UpdateInvoiceSettingsBody {
  return {
    prefix: values.prefix,
    footerNote: emptyToNull(values.footerNote),
    termsText: emptyToNull(values.termsText),
    showGstBreakup: values.showGstBreakup,
  };
}

/* -------------------------------------------------------------------------- */
/* Marketplace.                                                               */
/* -------------------------------------------------------------------------- */

export const marketplaceFormSchema = z.object({
  visible: z.boolean(),
  acceptsOrders: z.boolean(),
  acceptsRequests: z.boolean(),
  offersDelivery: z.boolean(),
});
export type MarketplaceFormValues = z.infer<typeof marketplaceFormSchema>;

/* -------------------------------------------------------------------------- */
/* Payments (M2 addendum).                                                    */
/* -------------------------------------------------------------------------- */

/** RBI IFSC: 4 letters (bank), 0, 6 letters or digits (branch). */
export const IFSC_PATTERN = /^[A-Z]{4}0[A-Z0-9]{6}$/;
/** Indian bank account numbers: 9–18 digits. */
export const ACCOUNT_NUMBER_PATTERN = /^\d{9,18}$/;

const digitsOnly = (value: string) => value.replace(/[\s-]/g, "");

const bankFormSchema = z.object({
  accountName: z.string().trim().max(100, "Use at most 100 characters."),
  accountNumber: z.string().trim().transform(digitsOnly),
  confirmAccountNumber: z.string().trim().transform(digitsOnly),
  ifsc: z
    .string()
    .trim()
    .transform((value) => value.toUpperCase()),
  bankName: z.string().trim().max(100, "Use at most 100 characters."),
  branch: z.string().trim().max(100, "Use at most 100 characters."),
});

function isBankEmpty(bank: z.output<typeof bankFormSchema>): boolean {
  return Object.values(bank).every((value) => value === "");
}

/**
 * Payment details form. `hasQrImage` comes from the server: UPI can be switched
 * on with a QR image alone, as the backend allows.
 */
export function makePaymentSettingsFormSchema(hasQrImage: boolean) {
  return z
    .object({
      acceptCash: z.boolean(),
      acceptUpi: z.boolean(),
      acceptBankTransfer: z.boolean(),
      upiId: z.string().trim(),
      upiName: z.string().trim().max(100, "Use at most 100 characters."),
      bank: bankFormSchema,
    })
    .superRefine((values, ctx) => {
      if (values.upiId !== "" && !UPI_ID_PATTERN.test(values.upiId)) {
        ctx.addIssue({
          code: "custom",
          path: ["upiId"],
          message: "Enter a UPI ID like shopname@okaxis.",
        });
      }
      if (values.acceptUpi && values.upiId === "" && !hasQrImage) {
        ctx.addIssue({
          code: "custom",
          path: ["upiId"],
          message: "Add a UPI ID or upload a QR code to accept UPI.",
        });
      }

      const { bank } = values;
      if (isBankEmpty(bank)) {
        if (values.acceptBankTransfer) {
          ctx.addIssue({
            code: "custom",
            path: ["bank", "accountName"],
            message: "Add the bank account details to accept bank transfers.",
          });
        }
        return;
      }
      const issue = (field: keyof typeof bank, message: string) =>
        ctx.addIssue({ code: "custom", path: ["bank", field], message });
      if (bank.accountName === "") issue("accountName", "Enter the account holder's name.");
      if (!ACCOUNT_NUMBER_PATTERN.test(bank.accountNumber)) {
        issue("accountNumber", "Enter the account number (9 to 18 digits).");
      } else if (bank.confirmAccountNumber !== bank.accountNumber) {
        issue("confirmAccountNumber", "The account numbers don't match.");
      }
      if (!IFSC_PATTERN.test(bank.ifsc))
        issue("ifsc", "Enter an 11-character IFSC, e.g. HDFC0001234.");
      if (bank.bankName === "") issue("bankName", "Enter the bank's name.");
    });
}
export type PaymentSettingsFormInput = z.input<ReturnType<typeof makePaymentSettingsFormSchema>>;
export type PaymentSettingsFormOutput = z.output<ReturnType<typeof makePaymentSettingsFormSchema>>;

export function paymentToForm(shop: Shop): PaymentSettingsFormInput {
  const { payment } = shop.settings;
  return {
    acceptCash: payment.acceptCash,
    acceptUpi: payment.acceptUpi,
    acceptBankTransfer: payment.acceptBankTransfer,
    upiId: payment.upiId ?? "",
    upiName: payment.upiName ?? "",
    bank: {
      accountName: payment.bank?.accountName ?? "",
      accountNumber: payment.bank?.accountNumber ?? "",
      confirmAccountNumber: payment.bank?.accountNumber ?? "",
      ifsc: payment.bank?.ifsc ?? "",
      bankName: payment.bank?.bankName ?? "",
      branch: payment.bank?.branch ?? "",
    },
  };
}

/** PATCH body: emptied UPI fields and bank details are sent as null to clear them. */
export function toPaymentBody(values: PaymentSettingsFormOutput): UpdatePaymentSettingsBody {
  const { bank } = values;
  return {
    acceptCash: values.acceptCash,
    acceptUpi: values.acceptUpi,
    acceptBankTransfer: values.acceptBankTransfer,
    upiId: emptyToNull(values.upiId),
    upiName: emptyToNull(values.upiName),
    bank: isBankEmpty(bank)
      ? null
      : {
          accountName: bank.accountName,
          accountNumber: bank.accountNumber,
          ifsc: bank.ifsc,
          bankName: bank.bankName,
          branch: emptyToNull(bank.branch),
        },
  };
}

/** "XXXXXX1234": account numbers are shown masked outside the form. */
export function maskAccountNumber(accountNumber: string): string {
  if (accountNumber.length <= 4) return accountNumber;
  return `${"•".repeat(Math.min(accountNumber.length - 4, 8))}${accountNumber.slice(-4)}`;
}
