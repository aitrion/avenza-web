import { z } from "zod";

import { userStatusSchema } from "@/features/auth/schemas";
import {
  addressFormSchema,
  addressToBody,
  addressToForm,
  EMPTY_ADDRESS,
  emptyToNull,
  locationFormSchema,
  locationToForm,
} from "@/features/shops/form-schemas";
import {
  shopSummarySchema,
  type Address,
  type Shop,
  type ShopLocation,
} from "@/features/shops/schemas";
import {
  isoDateSchema,
  optionalEmailInputSchema,
  optionalGstinInputSchema,
  optionalPhoneInputSchema,
} from "@/validations/common";

/* -------------------------------------------------------------------------- */
/* Response shapes (M2 contract, platform admin).                             */
/* -------------------------------------------------------------------------- */

function nullable<T extends z.ZodType>(schema: T) {
  return schema.nullish().transform((value) => value ?? null);
}

export const auditEntrySchema = z.object({
  id: z.string().min(1),
  action: z.string(),
  summary: z.string(),
  actorName: nullable(z.string()),
  shopId: nullable(z.string()),
  shopName: nullable(z.string()),
  createdAt: z.string(),
});
export type AuditEntry = z.infer<typeof auditEntrySchema>;

export const adminDashboardSchema = z.object({
  shops: z.object({
    total: z.number().int(),
    active: z.number().int(),
    suspended: z.number().int(),
    expired: z.number().int(),
    expiringSoon: z.number().int(),
  }),
  customers: z.object({ total: z.number().int(), newThisMonth: z.number().int() }),
  recentShops: z.array(shopSummarySchema),
  recentActivity: z.array(auditEntrySchema),
});
export type AdminDashboard = z.infer<typeof adminDashboardSchema>;

export const customerSummarySchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  email: z.string(),
  phone: nullable(z.string()),
  emailVerified: z.boolean(),
  status: userStatusSchema,
  createdAt: z.string(),
  lastLoginAt: nullable(z.string()),
});
export type CustomerSummary = z.infer<typeof customerSummarySchema>;

export const platformSettingsSchema = z.object({
  platformName: z.string(),
  supportEmail: nullable(z.string()),
  supportPhone: nullable(z.string()),
  defaultValidityDays: z.number().int(),
  marketplaceEnabled: z.boolean(),
  updatedAt: z.string(),
});
export type PlatformSettings = z.infer<typeof platformSettingsSchema>;

/* -------------------------------------------------------------------------- */
/* List parameters.                                                           */
/* -------------------------------------------------------------------------- */

export const SHOP_STATUS_FILTERS = ["all", "active", "expired", "suspended"] as const;
export type ShopStatusFilter = (typeof SHOP_STATUS_FILTERS)[number];

export const SHOP_SORTS = ["-createdAt", "name", "validTo"] as const;
export type ShopSort = (typeof SHOP_SORTS)[number];

export interface ShopListParams {
  q: string;
  status: ShopStatusFilter;
  sort: ShopSort;
  page: number;
  pageSize: number;
}

export interface CustomerListParams {
  q: string;
  page: number;
  pageSize: number;
}

export interface PageParams {
  page: number;
  pageSize: number;
}

/* -------------------------------------------------------------------------- */
/* Request bodies.                                                            */
/* -------------------------------------------------------------------------- */

export interface CreateShopBody {
  name: string;
  ownerName: string;
  owner: { email: string; phone?: string };
  contact?: { phone?: string; email?: string };
  gstin?: string;
  businessType?: string;
  address: Address;
  location?: NonNullable<ShopLocation>;
  validFrom?: string;
  validTo?: string;
}

/** PATCH /admin/shops/{shopId}: any POST field except `owner`; null clears a nullable field. */
export interface UpdateShopBody {
  name?: string;
  ownerName?: string;
  contact?: { phone: string | null; email: string | null };
  gstin?: string | null;
  businessType?: string | null;
  address?: Address;
  location?: ShopLocation;
  validFrom?: string;
  validTo?: string;
}

export type UpdatePlatformSettingsBody = Partial<Omit<PlatformSettings, "updatedAt">>;

/* -------------------------------------------------------------------------- */
/* Onboard / edit shop form.                                                  */
/* -------------------------------------------------------------------------- */

const requiredEmail = z
  .string()
  .trim()
  .min(1, "Enter the owner's email. The invitation is sent here.")
  .pipe(z.email("Enter a valid email address."));

export const shopFormSchema = z
  .object({
    name: z.string().trim().min(2, "Enter the shop name.").max(120, "Use at most 120 characters."),
    ownerName: z
      .string()
      .trim()
      .min(2, "Enter the owner's full name.")
      .max(100, "Use at most 100 characters."),
    owner: z.object({ email: requiredEmail, phone: optionalPhoneInputSchema }),
    contact: z.object({ phone: optionalPhoneInputSchema, email: optionalEmailInputSchema }),
    gstin: optionalGstinInputSchema,
    businessType: z.string().trim().max(60, "Use at most 60 characters."),
    address: addressFormSchema,
    location: locationFormSchema,
    validFrom: z.string().min(1, "Choose the start date.").pipe(isoDateSchema),
    validTo: z.string().min(1, "Choose the end date.").pipe(isoDateSchema),
  })
  // Only compares two filled-in dates; empty ones already have their own error.
  .refine((values) => !values.validFrom || !values.validTo || values.validTo >= values.validFrom, {
    path: ["validTo"],
    message: "The end date must be on or after the start date.",
  });
export type ShopFormInput = z.input<typeof shopFormSchema>;
export type ShopFormOutput = z.output<typeof shopFormSchema>;

export function emptyShopForm(validFrom: string, validTo: string): ShopFormInput {
  return {
    name: "",
    ownerName: "",
    owner: { email: "", phone: "" },
    contact: { phone: "", email: "" },
    gstin: "",
    businessType: "",
    address: { ...EMPTY_ADDRESS },
    location: { lat: "", lng: "" },
    validFrom,
    validTo,
  };
}

export function shopToForm(shop: Shop): ShopFormInput {
  return {
    name: shop.name,
    ownerName: shop.ownerName,
    owner: { email: shop.owner.email, phone: shop.owner.phone ?? "" },
    contact: { phone: shop.contact.phone ?? "", email: shop.contact.email ?? "" },
    gstin: shop.gstin ?? "",
    businessType: shop.businessType ?? "",
    address: addressToForm(shop.address),
    location: locationToForm(shop.location),
    validFrom: shop.validFrom,
    validTo: shop.validTo,
  };
}

/** POST body: optional fields left empty are omitted. */
export function toCreateShopBody(values: ShopFormOutput): CreateShopBody {
  const contact = {
    ...(values.contact.phone ? { phone: values.contact.phone } : {}),
    ...(values.contact.email ? { email: values.contact.email } : {}),
  };
  return {
    name: values.name,
    ownerName: values.ownerName,
    owner: {
      email: values.owner.email,
      ...(values.owner.phone ? { phone: values.owner.phone } : {}),
    },
    ...(Object.keys(contact).length ? { contact } : {}),
    ...(values.gstin ? { gstin: values.gstin } : {}),
    ...(values.businessType ? { businessType: values.businessType } : {}),
    address: addressToBody(values.address),
    ...(values.location ? { location: values.location } : {}),
    validFrom: values.validFrom,
    validTo: values.validTo,
  };
}

/** PATCH body: every editable field, with null clearing an emptied optional field. */
export function toUpdateShopBody(values: ShopFormOutput): UpdateShopBody {
  return {
    name: values.name,
    ownerName: values.ownerName,
    contact: { phone: emptyToNull(values.contact.phone), email: emptyToNull(values.contact.email) },
    gstin: emptyToNull(values.gstin),
    businessType: emptyToNull(values.businessType),
    address: addressToBody(values.address),
    location: values.location,
    validFrom: values.validFrom,
    validTo: values.validTo,
  };
}

/* -------------------------------------------------------------------------- */
/* Suspend, settings.                                                         */
/* -------------------------------------------------------------------------- */

export const suspendShopFormSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(5, "Explain why in a few words. The reason is recorded and shown to the team.")
    .max(500, "Use at most 500 characters."),
});
export type SuspendShopFormValues = z.input<typeof suspendShopFormSchema>;

export const platformSettingsFormSchema = z.object({
  platformName: z
    .string()
    .trim()
    .min(2, "Enter the platform name.")
    .max(60, "Use at most 60 characters."),
  supportEmail: optionalEmailInputSchema,
  supportPhone: optionalPhoneInputSchema,
  defaultValidityDays: z
    .string()
    .trim()
    .regex(/^\d+$/, "Enter a whole number of days.")
    .transform(Number)
    .pipe(
      z.number().int().min(1, "Use at least 1 day.").max(3650, "Use at most 3650 days (10 years)."),
    ),
  marketplaceEnabled: z.boolean(),
});
export type PlatformSettingsFormInput = z.input<typeof platformSettingsFormSchema>;
export type PlatformSettingsFormOutput = z.output<typeof platformSettingsFormSchema>;

export function settingsToForm(settings: PlatformSettings): PlatformSettingsFormInput {
  return {
    platformName: settings.platformName,
    supportEmail: settings.supportEmail ?? "",
    supportPhone: settings.supportPhone ?? "",
    defaultValidityDays: String(settings.defaultValidityDays),
    marketplaceEnabled: settings.marketplaceEnabled,
  };
}

/**
 * PATCH body. The contract types support contacts as `string|null`; an emptied
 * field is sent as null to clear it.
 */
export function toSettingsBody(values: PlatformSettingsFormOutput) {
  return {
    platformName: values.platformName,
    supportEmail: emptyToNull(values.supportEmail),
    supportPhone: emptyToNull(values.supportPhone),
    defaultValidityDays: values.defaultValidityDays,
    marketplaceEnabled: values.marketplaceEnabled,
  };
}
