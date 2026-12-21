"use client";

import { useQuery } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import type { Route } from "next";
import { useRouter } from "next/navigation";

import { useToast } from "@/components/feedback/toast";
import { BackLink } from "@/components/layout/back-link";
import { PageHeader } from "@/components/layout/page-header";
import { LoadingState } from "@/components/states";
import { addDaysToIsoDate, todayIsoDate } from "@/lib/format/date";

import { useCreateShopMutation } from "../hooks";
import { adminQueries } from "../queries";
import { emptyShopForm, toCreateShopBody } from "../schemas";
import { ShopForm } from "./shop-form";

/**
 * /platform-admin/shops/new. Validity defaults to today → today +
 * defaultValidityDays from the platform settings. If the settings can't load,
 * the end date starts empty and the operator picks it.
 */
export function OnboardShop() {
  const router = useRouter();
  const { notify } = useToast();
  const settings = useQuery(adminQueries.settings());
  const create = useCreateShopMutation();

  if (settings.isPending) return <LoadingState label="Preparing the form…" rows={6} />;

  const today = todayIsoDate();
  const days = settings.data?.defaultValidityDays;
  const defaults = emptyShopForm(today, days ? addDaysToIsoDate(today, days) : "");

  return (
    <div className="space-y-5">
      <BackLink href="/platform-admin/shops">All shops</BackLink>
      <PageHeader
        icon={UserPlus}
        title="Onboard a shop"
        description="Add the shop and its owner. The owner gets an email invitation to set their password."
      />
      <ShopForm
        mode="create"
        defaultValues={defaults}
        validityHint={days ? `Platform default: ${days} days.` : undefined}
        onCancel={() => router.push("/platform-admin/shops")}
        onSubmit={async (values) => {
          const shop = await create.mutateAsync(toCreateShopBody(values));
          notify(`${shop.name} is onboarded. Invitation sent to ${shop.owner.email}.`);
          router.push(`/platform-admin/shops/${shop.id}` as Route);
        }}
      />
    </div>
  );
}
