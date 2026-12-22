import type { Route } from "next";

/** Public marketplace and customer routes (M6). */
export const shopsHref = "/shops" as Route;
export const compareHref = (query: { q?: string; category?: string } = {}) => {
  const search = new URLSearchParams();
  if (query.q) search.set("q", query.q);
  if (query.category) search.set("category", query.category);
  const qs = search.toString();
  return `/compare${qs ? `?${qs}` : ""}` as Route;
};
/** Prefer the slug: it reads well and is stable. */
export const storefrontHref = (shop: { slug?: string | null; id: string }) =>
  `/shops/${encodeURIComponent(shop.slug || shop.id)}` as Route;
export const cartHref = "/cart" as Route;
export const checkoutHref = "/checkout" as Route;
