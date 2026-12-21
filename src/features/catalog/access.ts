import { hasPermission, PERMISSIONS } from "@/features/auth/permissions";
import type { Membership } from "@/features/auth/schemas";

/**
 * What the active membership may do with products and stock. Usability only:
 * the API authorises every request (D1, D2). Employees get catalog.view and
 * inventory.view, so they see lists and details without any write action.
 */
export interface CatalogAccess {
  canViewCatalog: boolean;
  canManageCatalog: boolean;
  /** Price and tax fields of an existing product. */
  canEditPrice: boolean;
  /** Purchase prices and stock value. */
  canViewCost: boolean;
  canViewInventory: boolean;
  canStockIn: boolean;
  canAdjust: boolean;
}

export function catalogAccess(
  membership: Pick<Membership, "permissions"> | undefined | null,
): CatalogAccess {
  const can = (permission: string) => hasPermission(membership, permission);
  return {
    canViewCatalog: can(PERMISSIONS.catalogView),
    canManageCatalog: can(PERMISSIONS.catalogManage),
    canEditPrice: can(PERMISSIONS.catalogPriceUpdate),
    canViewCost: can(PERMISSIONS.catalogCostView),
    canViewInventory: can(PERMISSIONS.inventoryView),
    canStockIn: can(PERMISSIONS.inventoryStockIn),
    canAdjust: can(PERMISSIONS.inventoryAdjust),
  };
}
