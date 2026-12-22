import type { Route } from "next";

/** The shop's online order queue (order.view). */
export const shopOrdersHref = (shopId: string) => `/business/${shopId}/orders` as Route;
