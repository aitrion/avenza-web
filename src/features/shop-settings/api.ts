import { apiRequest, apiRequestBlob } from "@/lib/api";
import { shopSchema, type Shop } from "@/features/shops/schemas";

import type {
  UpdateInvoiceSettingsBody,
  UpdateMarketplaceSettingsBody,
  UpdatePaymentSettingsBody,
  UpdateShopProfileBody,
  UpdateTaxSettingsBody,
  UploadQrBody,
} from "./schemas";

/* Shop-scoped profile and settings endpoints (M2 contract + addendum). Writes return the whole Shop. */

function shopPath(shopId: string): string {
  return `/shops/${encodeURIComponent(shopId)}`;
}

function patchShop(path: string, body: unknown): Promise<Shop> {
  return apiRequest(path, shopSchema, { method: "PATCH", body }).then((response) => response.data);
}

/** shop.view */
export async function getShop(shopId: string, signal?: AbortSignal): Promise<Shop> {
  return (await apiRequest(shopPath(shopId), shopSchema, { signal })).data;
}

/** shop.update */
export function updateShopProfile(shopId: string, body: UpdateShopProfileBody): Promise<Shop> {
  return patchShop(shopPath(shopId), body);
}

/** shop.settings.tax */
export function updateTaxSettings(shopId: string, body: UpdateTaxSettingsBody): Promise<Shop> {
  return patchShop(`${shopPath(shopId)}/settings/tax`, body);
}

/** shop.settings.invoice */
export function updateInvoiceSettings(
  shopId: string,
  body: UpdateInvoiceSettingsBody,
): Promise<Shop> {
  return patchShop(`${shopPath(shopId)}/settings/invoice`, body);
}

/** shop.update */
export function updateMarketplaceSettings(
  shopId: string,
  body: UpdateMarketplaceSettingsBody,
): Promise<Shop> {
  return patchShop(`${shopPath(shopId)}/settings/marketplace`, body);
}

/** shop.settings.payment */
export function updatePaymentSettings(
  shopId: string,
  body: UpdatePaymentSettingsBody,
): Promise<Shop> {
  return patchShop(`${shopPath(shopId)}/settings/payment`, body);
}

/** shop.settings.payment: replaces the UPI QR image. */
export async function uploadPaymentQr(shopId: string, body: UploadQrBody): Promise<Shop> {
  return (
    await apiRequest(`${shopPath(shopId)}/settings/payment/qr`, shopSchema, {
      method: "PUT",
      body,
      timeoutMs: 60_000,
    })
  ).data;
}

/** shop.settings.payment */
export async function deletePaymentQr(shopId: string): Promise<Shop> {
  return (
    await apiRequest(`${shopPath(shopId)}/settings/payment/qr`, shopSchema, { method: "DELETE" })
  ).data;
}

/** shop.view: the QR image bytes, for the settings preview. */
export function getPaymentQr(shopId: string, signal?: AbortSignal): Promise<Blob> {
  return apiRequestBlob(`${shopPath(shopId)}/settings/payment/qr`, { signal });
}
