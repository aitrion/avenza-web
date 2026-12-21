"use client";

import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";

import { shopScopeKey } from "@/features/shops/keys";

import * as api from "./api";
import type { KhataDebitBody, KhataPaymentBody, ReverseEntryBody } from "./schemas";

/**
 * A khata write changes balances (khata lists and summary, customer records)
 * and, for payments allocated to bills, the bills' paid amounts; payments also
 * count as money collected on the dashboard and in reports.
 */
function afterKhataWrite(queryClient: QueryClient, shopId: string) {
  const scope = shopScopeKey(shopId);
  for (const part of ["khata", "customers", "bills", "dashboard", "reports"] as const) {
    void queryClient.invalidateQueries({ queryKey: [...scope, part] });
  }
}

export function useRecordKhataPaymentMutation(shopId: string, customerId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: KhataPaymentBody) => api.recordKhataPayment(shopId, customerId, body),
    onSuccess: () => afterKhataWrite(queryClient, shopId),
  });
}

export function useAddKhataDebitMutation(shopId: string, customerId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: KhataDebitBody) => api.addKhataDebit(shopId, customerId, body),
    onSuccess: () => afterKhataWrite(queryClient, shopId),
  });
}

export function useReverseKhataEntryMutation(shopId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ entryId, body }: { entryId: string; body: ReverseEntryBody }) =>
      api.reverseKhataEntry(shopId, entryId, body),
    onSuccess: () => afterKhataWrite(queryClient, shopId),
  });
}
