import { Store } from "lucide-react";

/**
 * Where the active shop is always shown, so staff who belong to several shops
 * never act on the wrong one. The active shop comes from the URL
 * (/business/[shopId]/…); the shop name and switcher arrive with sign-in and
 * memberships (GET /me/memberships).
 */
export function ActiveShopSlot() {
  return (
    <p className="flex min-w-0 items-center gap-2 text-sm">
      <Store aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
      <span className="text-muted-foreground">Active shop:</span>
      <span className="truncate font-medium">None selected</span>
    </p>
  );
}
