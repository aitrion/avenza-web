import { z } from "zod";

import { pinCodeSchema } from "@/validations/common";

/* -------------------------------------------------------------------------- */
/* Customer PIN code (marketplace discovery).                                 */
/* -------------------------------------------------------------------------- */

export const pinCodeFormSchema = z.object({
  pinCode: pinCodeSchema,
});
export type PinCodeFormValues = z.infer<typeof pinCodeFormSchema>;

/* -------------------------------------------------------------------------- */
/* Shop shapes from the M2 contract (V1_BUILD_SPEC.md), shared by the platform */
/* admin and the business area. Objects strip unknown keys.                   */
/* -------------------------------------------------------------------------- */

/** `T | null` that also accepts a missing key (Go `omitempty`), always parsed to null. */
function nullable<T extends z.ZodType>(schema: T) {
  return schema.nullish().transform((value) => value ?? null);
}

export const addressSchema = z.object({
  line1: z.string(),
  line2: nullable(z.string()),
  city: z.string(),
  district: z.string(),
  state: z.string(),
  pinCode: z.string(),
});
export type Address = z.infer<typeof addressSchema>;

export const locationSchema = nullable(z.object({ lat: z.number(), lng: z.number() }));
export type ShopLocation = z.infer<typeof locationSchema>;

export const invitationStatusSchema = z.enum(["pending", "accepted", "expired"]);
export type InvitationStatus = z.infer<typeof invitationStatusSchema>;

export const shopOwnerSchema = z.object({
  userId: nullable(z.string()),
  name: z.string(),
  email: z.string(),
  phone: nullable(z.string()),
  invitationStatus: invitationStatusSchema,
});
export type ShopOwner = z.infer<typeof shopOwnerSchema>;

export const shopStatusSchema = z.enum(["active", "suspended"]);
export type ShopStatus = z.infer<typeof shopStatusSchema>;

export const shopContactSchema = z.object({
  phone: nullable(z.string()),
  email: nullable(z.string()),
});
export type ShopContact = z.infer<typeof shopContactSchema>;

export const shopTaxSettingsSchema = z.object({
  gstRegistered: z.boolean(),
  pricesIncludeTax: z.boolean(),
  defaultTaxRateBps: z.number().int(),
});

export const shopInvoiceSettingsSchema = z.object({
  prefix: z.string(),
  footerNote: nullable(z.string()),
  termsText: nullable(z.string()),
  showGstBreakup: z.boolean(),
});

export const bankDetailsSchema = z.object({
  accountName: z.string(),
  accountNumber: z.string(),
  ifsc: z.string(),
  bankName: z.string(),
  branch: nullable(z.string()),
});
export type BankDetails = z.infer<typeof bankDetailsSchema>;

/** M2 addendum: how customers can pay the shop directly. */
export const paymentSettingsSchema = z.object({
  acceptCash: z.boolean(),
  acceptUpi: z.boolean(),
  acceptBankTransfer: z.boolean(),
  upiId: nullable(z.string()),
  upiName: nullable(z.string()),
  hasQrImage: z.boolean(),
  qrImageUrl: nullable(z.string()),
  bank: nullable(bankDetailsSchema),
});
export type PaymentSettings = z.infer<typeof paymentSettingsSchema>;

/** What a shop without payment settings means (the field is additive in M2). */
export const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  acceptCash: true,
  acceptUpi: false,
  acceptBankTransfer: false,
  upiId: null,
  upiName: null,
  hasQrImage: false,
  qrImageUrl: null,
  bank: null,
};

export const shopMarketplaceSchema = z.object({
  visible: z.boolean(),
  acceptsOrders: z.boolean(),
  acceptsRequests: z.boolean(),
  /** M6 (additive): home delivery besides pickup. A missing key means pickup only. */
  offersDelivery: z
    .boolean()
    .optional()
    .transform((value) => value ?? false),
});

export const shopSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  slug: z.string(),
  ownerName: z.string(),
  contact: shopContactSchema,
  gstin: nullable(z.string()),
  businessType: nullable(z.string()),
  address: addressSchema,
  location: locationSchema,
  validFrom: z.string(),
  validTo: z.string(),
  status: shopStatusSchema,
  isExpired: z.boolean(),
  /** active && within validity. */
  isAccessible: z.boolean(),
  owner: shopOwnerSchema,
  settings: z.object({
    tax: shopTaxSettingsSchema,
    invoice: shopInvoiceSettingsSchema,
    // Additive (M2 addendum): an older response without it means cash only.
    payment: paymentSettingsSchema
      .optional()
      .transform((value) => value ?? DEFAULT_PAYMENT_SETTINGS),
  }),
  marketplace: shopMarketplaceSchema,
  suspendedReason: nullable(z.string()),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Shop = z.infer<typeof shopSchema>;

export const shopSummarySchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  ownerName: z.string(),
  address: addressSchema.pick({ city: true, district: true, state: true, pinCode: true }),
  contact: shopContactSchema,
  status: shopStatusSchema,
  isExpired: z.boolean(),
  validFrom: z.string(),
  validTo: z.string(),
  owner: shopOwnerSchema.pick({ name: true, email: true, invitationStatus: true }),
  createdAt: z.string(),
});
export type ShopSummary = z.infer<typeof shopSummarySchema>;
