import type { Route } from "next";

/** Business routes for bills, customers and khata (M4). */
export const billsHref = (shopId: string) => `/business/${shopId}/bills` as Route;
export const newBillHref = (shopId: string) => `/business/${shopId}/bills/new` as Route;
export const billHref = (shopId: string, billId: string) =>
  `/business/${shopId}/bills/${billId}` as Route;
export const customersHref = (shopId: string) => `/business/${shopId}/customers` as Route;
export const customerHref = (shopId: string, customerId: string) =>
  `/business/${shopId}/customers/${customerId}` as Route;
export const khataHref = (shopId: string) => `/business/${shopId}/khata` as Route;
export const customerKhataHref = (shopId: string, customerId: string) =>
  `/business/${shopId}/khata/${customerId}` as Route;
