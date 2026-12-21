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
  inventoryView: "inventory.view",
  billCreate: "bill.create",
  billViewOwn: "bill.view_own",
  billViewAll: "bill.view_all",
  customerView: "customer.view",
  khataView: "khata.view",
  orderView: "order.view",
  reportView: "report.view",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export function hasPermission(
  membership: Pick<Membership, "permissions"> | undefined | null,
  permission: string,
): boolean {
  return membership?.permissions.includes(permission) ?? false;
}
