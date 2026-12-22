"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Globe } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";

import { useToast } from "@/components/feedback/toast";
import { SwitchField } from "@/components/forms/switch-field";
import type { Shop } from "@/features/shops/schemas";
import { describeApiError } from "@/lib/api";

import { useUpdateMarketplaceSettingsMutation } from "../hooks";
import { marketplaceFormSchema, type MarketplaceFormValues } from "../schemas";
import { SettingsSection } from "./settings-section";

const TOGGLES = [
  {
    name: "visible",
    label: "Show my shop on the marketplace",
    description: "Customers searching by PIN code can find your shop and products.",
  },
  {
    name: "acceptsOrders",
    label: "Take online orders",
    description:
      "Customers can order for pickup (or delivery, below) and pay you by cash, UPI or bank transfer.",
  },
  {
    name: "offersDelivery",
    label: "Offer home delivery",
    description:
      "Customers can choose delivery to their address as well as pickup. Cash on delivery is offered when you accept cash.",
  },
  {
    name: "acceptsRequests",
    label: "Accept product requests",
    description: "Customers can ask for products before paying; you confirm them first.",
  },
] as const;

/** Marketplace visibility and ordering (PATCH …/settings/marketplace). */
export function MarketplaceSection({ shop, canEdit }: { shop: Shop; canEdit: boolean }) {
  const { notify } = useToast();
  const update = useUpdateMarketplaceSettingsMutation(shop.id);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<MarketplaceFormValues>({
    resolver: zodResolver(marketplaceFormSchema),
    defaultValues: shop.marketplace,
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    try {
      const saved = await update.mutateAsync(values);
      form.reset(saved.marketplace);
      notify("Marketplace settings saved.");
    } catch (caught) {
      setError(describeApiError(caught).message);
    }
  });

  return (
    <SettingsSection
      id="settings-marketplace"
      icon={Globe}
      title="Marketplace"
      hint={
        shop.isAccessible
          ? "Control how customers find and order from your shop."
          : "Your shop is not active, so it's hidden from customers whatever you choose here."
      }
      canEdit={canEdit}
      onSubmit={onSubmit}
      pending={update.isPending}
      dirty={form.formState.isDirty}
      onReset={() => {
        form.reset(shop.marketplace);
        setError(null);
      }}
      error={error}
      saveLabel="Save marketplace settings"
    >
      {TOGGLES.map((toggle) => (
        <Controller
          key={toggle.name}
          control={form.control}
          name={toggle.name}
          render={({ field }) => (
            <SwitchField
              id={`marketplace-${toggle.name}`}
              label={toggle.label}
              description={toggle.description}
              checked={field.value}
              onCheckedChange={field.onChange}
              disabled={!canEdit}
            />
          )}
        />
      ))}
    </SettingsSection>
  );
}
