"use client";

import { useQuery } from "@tanstack/react-query";
import { FileText, Globe, Percent, Settings, Store, Wallet } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { LoadingState, PermissionDeniedState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { hasPermission, PERMISSIONS } from "@/features/auth/permissions";
import type { Membership } from "@/features/auth/schemas";
import type { Shop } from "@/features/shops/schemas";
import { useActiveMembership } from "@/hooks/use-active-membership";

import { shopSettingsQueries } from "../queries";
import { InvoiceSection } from "./invoice-section";
import { MarketplaceSection } from "./marketplace-section";
import { PaymentSection } from "./payment-section";
import { ProfileSection } from "./profile-section";
import { TaxSection } from "./tax-section";

type TabValue = "profile" | "tax" | "invoice" | "marketplace" | "payment";

/**
 * /business/[shopId]/settings: shop profile, GST, invoice, marketplace and
 * payments. Each tab edits with its own permission; without it the tab is
 * read-only, and Payments (bank details) is hidden. Usability only: the API
 * authorises every write.
 */
export function ShopSettings({ shopId }: { shopId: string }) {
  const { membership, memberships } = useActiveMembership();
  const canView = hasPermission(membership, PERMISSIONS.shopView);
  const shop = useQuery({ ...shopSettingsQueries.detail(shopId), enabled: canView });

  if (memberships === undefined) return <LoadingState label="Loading shop…" rows={6} />;
  if (!membership || !canView) {
    return (
      <PermissionDeniedState
        title="You can't see this shop's settings"
        action={
          <Button asChild variant="outline">
            <Link href="/business">See your shops</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        icon={Settings}
        title="Shop settings"
        description="Your shop's details, GST, invoices, marketplace and how customers pay you."
      />
      <QueryState
        query={shop}
        errorTitle="We couldn't load the shop settings"
        loading={<LoadingState label="Loading settings…" rows={8} />}
      >
        {(data) => <SettingsTabs shop={data} membership={membership} />}
      </QueryState>
    </div>
  );
}

function SettingsTabs({ shop, membership }: { shop: Shop; membership: Membership }) {
  const [tab, setTab] = useState<TabValue>("profile");
  const can = (permission: string) => hasPermission(membership, permission);
  const tabs = [
    { value: "profile", label: "Profile", icon: Store },
    { value: "tax", label: "GST & tax", icon: Percent },
    { value: "invoice", label: "Invoice", icon: FileText },
    { value: "marketplace", label: "Marketplace", icon: Globe },
    ...(can(PERMISSIONS.shopSettingsPayment)
      ? [{ value: "payment", label: "Payments", icon: Wallet } as const]
      : []),
  ] as const satisfies readonly { value: TabValue; label: string; icon: typeof Store }[];

  return (
    <Tabs value={tab} onValueChange={(value) => setTab(value as TabValue)} className="gap-5">
      <TabsList
        aria-label="Settings sections"
        className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-2xl bg-card p-1 shadow-sm ring-1 ring-slate-200/80 sm:w-fit"
      >
        {tabs.map(({ value, label, icon: Icon }) => (
          <TabsTrigger
            key={value}
            value={value}
            className="min-h-10 flex-none rounded-xl px-3.5 font-semibold text-slate-600 data-[state=active]:bg-linear-to-br data-[state=active]:from-primary data-[state=active]:to-primary-dark data-[state=active]:text-white data-[state=active]:shadow-brand"
          >
            <Icon aria-hidden="true" />
            {label}
          </TabsTrigger>
        ))}
      </TabsList>
      {/* forceMount keeps unsaved edits when switching tabs. */}
      <TabsContent value="profile" forceMount className="data-[state=inactive]:hidden">
        <ProfileSection shop={shop} canEdit={can(PERMISSIONS.shopUpdate)} />
      </TabsContent>
      <TabsContent value="tax" forceMount className="data-[state=inactive]:hidden">
        <TaxSection shop={shop} canEdit={can(PERMISSIONS.shopSettingsTax)} />
      </TabsContent>
      <TabsContent value="invoice" forceMount className="data-[state=inactive]:hidden">
        <InvoiceSection shop={shop} canEdit={can(PERMISSIONS.shopSettingsInvoice)} />
      </TabsContent>
      <TabsContent value="marketplace" forceMount className="data-[state=inactive]:hidden">
        <MarketplaceSection shop={shop} canEdit={can(PERMISSIONS.shopUpdate)} />
      </TabsContent>
      {can(PERMISSIONS.shopSettingsPayment) ? (
        <TabsContent value="payment" forceMount className="data-[state=inactive]:hidden">
          <PaymentSection shop={shop} canEdit />
        </TabsContent>
      ) : null}
    </Tabs>
  );
}
