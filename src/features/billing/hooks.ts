"use client";

import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import { useDebouncedValue } from "@/hooks/use-debounced-value";

import { shopScopeKey } from "@/features/shops/keys";

import * as api from "./api";
import { billKeys, billQueries } from "./queries";
import type { Bill, CancelBillBody, CreateBillBody } from "./schemas";

/**
 * A saved or cancelled bill changes stock, product lists, customer stats, khata
 * balances, dashboards and reports: store the bill and refetch all of those in
 * the background.
 */
export function storeBill(queryClient: QueryClient, shopId: string, bill: Bill) {
  queryClient.setQueryData(billKeys.detail(shopId, bill.id), bill);
  const scope = shopScopeKey(shopId);
  for (const part of ["inventory", "customers", "khata", "dashboard", "reports"] as const) {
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

/** How long the draft must stay unchanged before the POS asks for new totals. */
export const PREVIEW_DEBOUNCE_MS = 300;

/**
 * The server's totals for a POS draft. The body is debounced (as JSON, so a new
 * object with the same contents changes nothing); each distinct body is its own
 * query, and a request still in flight when the draft changes is aborted.
 * `isCurrent` is true only when the totals match the draft exactly as it is now.
 */
export function useBillPreview(
  shopId: string,
  body: CreateBillBody,
  enabled: boolean,
  delayMs: number = PREVIEW_DEBOUNCE_MS,
) {
  const json = JSON.stringify(body);
  const debouncedJson = useDebouncedValue(json, delayMs);
  const debouncedBody = useMemo(() => JSON.parse(debouncedJson) as CreateBillBody, [debouncedJson]);
  // Fetch only once the debounce has settled on the current draft: when the
  // preview is first enabled, the debounced body still holds the old (empty)
  // draft for a moment and must not be sent.
  const query = useQuery({
    ...billQueries.preview(shopId, debouncedBody),
    enabled: enabled && debouncedJson === json,
  });
  const isCurrent =
    enabled &&
    debouncedJson === json &&
    query.isSuccess &&
    !query.isPlaceholderData &&
    !query.isFetching;
  return {
    data: enabled ? query.data : undefined,
    error: enabled && query.isError && !query.isPlaceholderData ? query.error : null,
    isCurrent,
    isUpdating: enabled && !isCurrent && !query.isError,
  };
}
