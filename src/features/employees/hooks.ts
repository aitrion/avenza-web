"use client";

import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";

import * as api from "./api";
import { employeeKeys } from "./queries";
import type { CreateEmployeeBody, Employee, PermissionOverrides } from "./schemas";

/** Puts the server's answer into every cached list, then refetches them in the background. */
function storeEmployee(queryClient: QueryClient, shopId: string, employee: Employee) {
  queryClient.setQueriesData<Employee[]>(
    { queryKey: [...employeeKeys.all(shopId), "list"] },
    (list) => list?.map((item) => (item.membershipId === employee.membershipId ? employee : item)),
  );
  void queryClient.invalidateQueries({ queryKey: [...employeeKeys.all(shopId), "list"] });
}

export function useCreateEmployeeMutation(shopId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateEmployeeBody) => api.createEmployee(shopId, body),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: [...employeeKeys.all(shopId), "list"] }),
  });
}

export function useUpdateEmployeeOverridesMutation(shopId: string, membershipId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (overrides: PermissionOverrides) =>
      api.updateEmployeeOverrides(shopId, membershipId, overrides),
    onSuccess: (employee) => storeEmployee(queryClient, shopId, employee),
  });
}

export function useSetEmployeeEnabledMutation(shopId: string, membershipId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (enabled: boolean) =>
      enabled
        ? api.enableEmployee(shopId, membershipId)
        : api.disableEmployee(shopId, membershipId),
    onSuccess: (employee) => storeEmployee(queryClient, shopId, employee),
  });
}

export function useResendEmployeeInviteMutation(shopId: string, membershipId: string) {
  return useMutation({ mutationFn: () => api.resendEmployeeInvite(shopId, membershipId) });
}
