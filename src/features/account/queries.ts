import { keepPreviousData, queryOptions } from "@tanstack/react-query";

import * as api from "./api";
import type { MyBillListParams } from "./schemas";

/** The signed-in user's data lives under ["me", …] and is cleared on logout. */
export const accountKeys = {
  bills: () => ["me", "bills"] as const,
  billList: (params: MyBillListParams) => [...accountKeys.bills(), "list", params] as const,
  bill: (billId: string) => [...accountKeys.bills(), "detail", billId] as const,
  khata: () => ["me", "khata"] as const,
  khataOverview: () => [...accountKeys.khata(), "overview"] as const,
  shopKhata: (shopId: string, page: { page: number; pageSize: number }) =>
    [...accountKeys.khata(), "shop", shopId, page] as const,
};

export const accountQueries = {
  bills: (params: MyBillListParams) =>
    queryOptions({
      queryKey: accountKeys.billList(params),
      queryFn: ({ signal }) => api.listMyBills(params, signal),
      placeholderData: keepPreviousData,
    }),
  bill: (billId: string) =>
    queryOptions({
      queryKey: accountKeys.bill(billId),
      queryFn: ({ signal }) => api.getMyBill(billId, signal),
    }),
  khata: () =>
    queryOptions({
      queryKey: accountKeys.khataOverview(),
      queryFn: ({ signal }) => api.getMyKhata(signal),
    }),
  shopKhata: (shopId: string, page: { page: number; pageSize: number }) =>
    queryOptions({
      queryKey: accountKeys.shopKhata(shopId, page),
      queryFn: ({ signal }) => api.getMyShopKhata(shopId, page, signal),
      placeholderData: keepPreviousData,
    }),
};
