import type { Route } from "next";

/** Customer account routes (M6). */
export const accountHref = "/account" as Route;
export const myOrdersHref = "/account/orders" as Route;
export const myOrderHref = (orderId: string) => `/account/orders/${orderId}` as Route;
export const myBillsHref = "/account/bills" as Route;
export const myBillHref = (billId: string) => `/account/bills/${billId}` as Route;
export const myKhataHref = "/account/khata" as Route;
export const myShopKhataHref = (shopId: string) => `/account/khata/${shopId}` as Route;
export const profileHref = "/account/profile" as Route;
