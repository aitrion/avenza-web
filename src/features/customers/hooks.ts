"use client";

import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";

import * as api from "./api";
import { customerKeys } from "./queries";
import type { CreateCustomerBody, ShopCustomer, UpdateCustomerBody } from "./schemas";

/** Stores the server's customer and refetches lists and lookups in the background. */
export function storeCustomer(queryClient: QueryClient, shopId: string, customer: ShopCustomer) {
  queryClient.setQueryData(customerKeys.detail(shopId, customer.id), customer);
  void queryClient.invalidateQueries({ queryKey: customerKeys.lists(shopId) });
  void queryClient.invalidateQueries({
    queryKey: [...customerKeys.all(shopId), "lookup"],
  });
}

export function useCreateCustomerMutation(shopId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateCustomerBody) => api.createCustomer(shopId, body),
    onSuccess: (customer) => storeCustomer(queryClient, shopId, customer),
  });
}

export function useUpdateCustomerMutation(shopId: string, customerId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateCustomerBody) => api.updateCustomer(shopId, customerId, body),
    onSuccess: (customer) => {
      storeCustomer(queryClient, shopId, customer);
      // Khata accounts show the customer's name and phone.
      void queryClient.invalidateQueries({ queryKey: ["shops", shopId, "khata"] });
    },
  });
}
