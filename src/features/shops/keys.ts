/**
 * Every shop-scoped query key starts with ["shops", shopId] (docs/CONVENTIONS.md),
 * so one call can drop a shop's cache on shop switch or lost access.
 */
export const shopScopeKey = (shopId: string) => ["shops", shopId] as const;
