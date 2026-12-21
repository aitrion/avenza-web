import { queryOptions } from "@tanstack/react-query";

import { shopScopeKey } from "@/features/shops/keys";

import { getPermissionOptions, listEmployees } from "./api";
import type { EmployeeStatusFilter } from "./schemas";

export const employeeKeys = {
  all: (shopId: string) => [...shopScopeKey(shopId), "employees"] as const,
  list: (shopId: string, status: EmployeeStatusFilter) =>
    [...employeeKeys.all(shopId), "list", { status }] as const,
  permissionOptions: (shopId: string) =>
    [...employeeKeys.all(shopId), "permission-options"] as const,
};

export const employeeQueries = {
  list: (shopId: string, status: EmployeeStatusFilter = "all") =>
    queryOptions({
      queryKey: employeeKeys.list(shopId, status),
      queryFn: ({ signal }) => listEmployees(shopId, status, signal),
    }),
  permissionOptions: (shopId: string) =>
    queryOptions({
      queryKey: employeeKeys.permissionOptions(shopId),
      queryFn: ({ signal }) => getPermissionOptions(shopId, signal),
      staleTime: 10 * 60_000,
    }),
};
