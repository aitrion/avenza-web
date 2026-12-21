"use client";

import { useQuery } from "@tanstack/react-query";
import { Pencil } from "lucide-react";
import type { Route } from "next";
import { useRouter } from "next/navigation";

import { useToast } from "@/components/feedback/toast";
import { BackLink } from "@/components/layout/back-link";
import { PageHeader } from "@/components/layout/page-header";
import { LoadingState, QueryState } from "@/components/states";

import { useUpdateShopMutation } from "../hooks";
import { adminQueries } from "../queries";
import { shopToForm, toUpdateShopBody } from "../schemas";
import { ShopForm } from "./shop-form";

/** /platform-admin/shops/[shopId]/edit: the onboard form, prefilled, saving with PATCH. */
export function EditShop({ shopId }: { shopId: string }) {
  const router = useRouter();
  const { notify } = useToast();
  const shop = useQuery(adminQueries.shop(shopId));
  const update = useUpdateShopMutation(shopId);
  const detailHref = `/platform-admin/shops/${shopId}` as Route;

  return (
    <div className="space-y-5">
      <BackLink href={detailHref}>Back to shop</BackLink>
      <QueryState
        query={shop}
        errorTitle="We couldn't load this shop"
        loading={<LoadingState label="Loading shop…" rows={6} />}
      >
        {(data) => (
          <>
            <PageHeader
              icon={Pencil}
              title={`Edit ${data.name}`}
              description="Changes apply at once."
            />
            <ShopForm
              // Re-mount if another tab changed the shop while this one was open.
              key={data.updatedAt}
              mode="edit"
              defaultValues={shopToForm(data)}
              onCancel={() => router.push(detailHref)}
              onSubmit={async (values) => {
                const saved = await update.mutateAsync(toUpdateShopBody(values));
                notify(`${saved.name} is updated.`);
                router.push(detailHref);
              }}
            />
          </>
        )}
      </QueryState>
    </div>
  );
}
