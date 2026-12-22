import {
  BarChart3,
  BookOpenCheck,
  Boxes,
  ClipboardList,
  Package,
  ReceiptText,
  ScanBarcode,
  Settings,
  UserCog,
  Users,
} from "lucide-react";
import type { Route } from "next";

import { CardTitle, DashCard, ShortcutTile } from "@/components/dashboard";
import type { Membership } from "@/features/auth/schemas";
import { hasPermission, PERMISSIONS } from "@/features/auth/permissions";
import { billsHref, customersHref, khataHref, newBillHref } from "@/features/billing/links";
import { shopOrdersHref } from "@/features/orders/links";
import { reportsHref } from "@/features/reports/links";

/** Shortcuts filtered by the membership's permissions (usability only; the API authorises). */
export function QuickActions({
  membership,
  needStock,
  className,
  delay = 300,
}: {
  membership: Membership;
  /** Low plus out-of-stock products, when known (owner dashboard). */
  needStock?: number;
  className?: string;
  delay?: number;
}) {
  const can = (permission: string) => hasPermission(membership, permission);
  const shopId = membership.shopId;
  return (
    <DashCard className={className} delay={delay}>
      <CardTitle title="Quick actions" hint="Jump straight to work" />
      <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-2">
        {can(PERMISSIONS.billCreate) ? (
          <ShortcutTile
            primary
            title="New bill"
            meta="Scan and bill"
            icon={ScanBarcode}
            href={newBillHref(shopId)}
          />
        ) : null}
        {can(PERMISSIONS.billViewAll) || can(PERMISSIONS.billViewOwn) ? (
          <ShortcutTile
            title={can(PERMISSIONS.billViewAll) ? "Bills" : "Your bills"}
            meta="Print and share"
            icon={ReceiptText}
            tone="indigo"
            href={billsHref(shopId)}
          />
        ) : null}
        {can(PERMISSIONS.reportView) ? (
          <ShortcutTile
            title="Reports"
            meta="Sales, GST, stock"
            icon={BarChart3}
            tone="emerald"
            href={reportsHref(shopId)}
          />
        ) : null}
        {can(PERMISSIONS.catalogView) ? (
          <ShortcutTile
            title="Products"
            meta="Prices, GST, codes"
            icon={Package}
            tone="sky"
            href={`/business/${shopId}/products` as Route}
          />
        ) : null}
        {can(PERMISSIONS.inventoryView) ? (
          <ShortcutTile
            title="Inventory"
            meta={
              needStock && needStock > 0
                ? `${needStock.toLocaleString("en-IN")} need stock`
                : "Stock and movements"
            }
            warn={Boolean(needStock && needStock > 0)}
            icon={Boxes}
            tone="emerald"
            href={`/business/${shopId}/inventory` as Route}
          />
        ) : null}
        {can(PERMISSIONS.customerView) ? (
          <ShortcutTile
            title="Customers"
            meta="Profiles and history"
            icon={Users}
            tone="violet"
            href={customersHref(shopId)}
          />
        ) : null}
        {can(PERMISSIONS.khataView) ? (
          <ShortcutTile
            title="Khata"
            meta="Dues and payments"
            icon={BookOpenCheck}
            tone="amber"
            href={khataHref(shopId)}
          />
        ) : null}
        {can(PERMISSIONS.orderView) ? (
          <ShortcutTile
            title="Orders"
            meta="Online orders"
            icon={ClipboardList}
            tone="orange"
            href={shopOrdersHref(shopId)}
          />
        ) : null}
        {can(PERMISSIONS.staffView) ? (
          <ShortcutTile
            title="Employees"
            meta="Team and permissions"
            icon={UserCog}
            tone="indigo"
            href={`/business/${shopId}/employees` as Route}
          />
        ) : null}
        {can(PERMISSIONS.shopView) ? (
          <ShortcutTile
            title="Shop settings"
            meta="Profile, GST, payments"
            icon={Settings}
            tone="sky"
            href={`/business/${shopId}/settings` as Route}
          />
        ) : null}
      </div>
    </DashCard>
  );
}
