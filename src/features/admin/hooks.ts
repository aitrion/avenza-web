"use client";

import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";

import type { Shop } from "@/features/shops/schemas";

import * as adminApi from "./api";
import { adminKeys } from "./queries";
import type { CreateShopBody, UpdatePlatformSettingsBody, UpdateShopBody } from "./schemas";

/**
 * Platform-admin mutations. A shop write stores the returned Shop in its detail
 * query and marks lists and the dashboard stale, so every screen shows the
 * server's answer without a manual refresh.
 */

function storeShop(queryClient: QueryClient, shop: Shop) {
  queryClient.setQueryData(adminKeys.shop(shop.id), shop);
  void queryClient.invalidateQueries({ queryKey: [...adminKeys.shops(), "list"] });
  void queryClient.invalidateQueries({ queryKey: adminKeys.dashboard() });
}

export function useCreateShopMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateShopBody) => adminApi.createShop(body),
    onSuccess: (shop) => storeShop(queryClient, shop),
  });
}

export function useUpdateShopMutation(shopId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateShopBody) => adminApi.updateShop(shopId, body),
    onSuccess: (shop) => storeShop(queryClient, shop),
  });
}

export function useSuspendShopMutation(shopId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (reason: string) => adminApi.suspendShop(shopId, reason),
    onSuccess: (shop) => storeShop(queryClient, shop),
  });
}

export function useActivateShopMutation(shopId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => adminApi.activateShop(shopId),
    onSuccess: (shop) => storeShop(queryClient, shop),
  });
}

export function useResendShopInviteMutation(shopId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => adminApi.resendShopInvite(shopId),
    // The invitation status (e.g. expired → pending) may change.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminKeys.shop(shopId) }),
  });
}

export function useUpdateSettingsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdatePlatformSettingsBody) => adminApi.updateSettings(body),
    onSuccess: (settings) => queryClient.setQueryData(adminKeys.settings(), settings),
  });
}
