import type { Membership } from "./schemas";

/**
 * Shop permission strings (avenza-backend docs/ROLE_PERMISSION_MATRIX.md). Code
 * checks permissions, never role names (D1). Hiding UI by permission is for
 * usability only: the backend authorises every request.
 */
export const PERMISSIONS = {
  shopView: "shop.view",
  shopUpdate: "shop.update",
  shopSettingsTax: "shop.settings.tax",
  shopSettingsInvoice: "shop.settings.invoice",
  shopSettingsPayment: "shop.settings.payment",
  staffView: "staff.view",
  staffManage: "staff.manage",
  catalogView: "catalog.view",
  catalogManage: "catalog.manage",
  /** Edit price and tax fields of an existing product (M3 contract). */
  catalogPriceUpdate: "catalog.price.update",
  /** See purchase prices and stock value. */
  catalogCostView: "catalog.cost.view",
  inventoryView: "inventory.view",
  inventoryStockIn: "inventory.stock_in",
  inventoryAdjust: "inventory.adjust",
  billCreate: "bill.create",
  billViewOwn: "bill.view_own",
  billViewAll: "bill.view_all",
  /** Bill-level discounts and changing an item's price on a bill (M4). */
  billDiscount: "bill.discount",
  billCancel: "bill.cancel",
  customerView: "customer.view",
  customerCreate: "customer.create",
  /** Edit shop customers (M4, owner). */
  customerManage: "customer.manage",
  khataView: "khata.view",
  /** Record khata payments, manual credit and reversals (owner). */
  khataManage: "khata.manage",
  /** See the shop's online order queue (M6; owner, employee toggle off by default). */
  orderView: "order.view",
  /** Accept, prepare, complete, reject and cancel orders; confirm payments (M6). */
  orderManage: "order.manage",
  reportView: "report.view",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export function hasPermission(
  membership: Pick<Membership, "permissions"> | undefined | null,
  permission: string,
): boolean {
  return membership?.permissions.includes(permission) ?? false;
}
