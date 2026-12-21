"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { authKeys } from "@/features/auth/queries";
import type { Shop } from "@/features/shops/schemas";

import * as api from "./api";
import { shopSettingsKeys } from "./queries";
import type {
  UpdateInvoiceSettingsBody,
  UpdateMarketplaceSettingsBody,
  UpdatePaymentSettingsBody,
  UpdateShopProfileBody,
  UpdateTaxSettingsBody,
  UploadQrBody,
} from "./schemas";

/**
 * Every settings write answers with the whole Shop: store it, and refresh the
 * memberships because they carry the shop's name (shown in the top bar).
 */
function useShopWrite<TBody>(
  shopId: string,
  write: (shopId: string, body: TBody) => Promise<Shop>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: TBody) => write(shopId, body),
    onSuccess: (shop) => {
      queryClient.setQueryData(shopSettingsKeys.detail(shopId), shop);
      void queryClient.invalidateQueries({ queryKey: authKeys.memberships() });
    },
  });
}

export function useUpdateShopProfileMutation(shopId: string) {
  return useShopWrite<UpdateShopProfileBody>(shopId, api.updateShopProfile);
}

export function useUpdateTaxSettingsMutation(shopId: string) {
  return useShopWrite<UpdateTaxSettingsBody>(shopId, api.updateTaxSettings);
}

export function useUpdateInvoiceSettingsMutation(shopId: string) {
  return useShopWrite<UpdateInvoiceSettingsBody>(shopId, api.updateInvoiceSettings);
}

export function useUpdateMarketplaceSettingsMutation(shopId: string) {
  return useShopWrite<UpdateMarketplaceSettingsBody>(shopId, api.updateMarketplaceSettings);
}

export function useUpdatePaymentSettingsMutation(shopId: string) {
  return useShopWrite<UpdatePaymentSettingsBody>(shopId, api.updatePaymentSettings);
}

export function useUploadPaymentQrMutation(shopId: string) {
  return useShopWrite<UploadQrBody>(shopId, api.uploadPaymentQr);
}

export function useDeletePaymentQrMutation(shopId: string) {
  return useShopWrite<void>(shopId, (id) => api.deletePaymentQr(id));
}
