"use client";

import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";

import { shopScopeKey } from "@/features/shops/keys";

import * as api from "./api";
import { billKeys } from "./queries";
import type { Bill, CancelBillBody, CreateBillBody } from "./schemas";

/**
 * A saved or cancelled bill changes stock, product lists, customer stats and
 * khata balances: store the bill and refetch all of those in the background.
 */
export function storeBill(queryClient: QueryClient, shopId: string, bill: Bill) {
  queryClient.setQueryData(billKeys.detail(shopId, bill.id), bill);
  const scope = shopScopeKey(shopId);
  for (const part of ["inventory", "customers", "khata"] as const) {
    void queryClient.invalidateQueries({ queryKey: [...scope, part] });
  }
  void queryClient.invalidateQueries({ queryKey: [...scope, "products", "list"] });
  void queryClient.invalidateQueries({ queryKey: [...scope, "products", "detail"] });
  void queryClient.invalidateQueries({ queryKey: billKeys.lists(shopId) });
}

export function useCreateBillMutation(shopId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ body, idempotencyKey }: { body: CreateBillBody; idempotencyKey: string }) =>
      api.createBill(shopId, body, idempotencyKey),
    onSuccess: (bill) => storeBill(queryClient, shopId, bill),
  });
}

export function useCancelBillMutation(shopId: string, billId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CancelBillBody) => api.cancelBill(shopId, billId, body),
    onSuccess: (bill) => storeBill(queryClient, shopId, bill),
  });
}
