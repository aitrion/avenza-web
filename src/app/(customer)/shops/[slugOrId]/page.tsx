import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { LoadingState } from "@/components/states";
import { ShopStorefront } from "@/features/marketplace/components/shop-storefront";

export const metadata: Metadata = { title: "Shop" };

/** A shop's storefront, by slug or ID. */
export default async function ShopStorefrontPage({ params }: PageProps<"/shops/[slugOrId]">) {
  const { slugOrId } = await params;
  const value = decodeURIComponent(slugOrId);
  if (!/^[a-zA-Z0-9-]{1,120}$/.test(value)) notFound();
  return (
    <Suspense
      fallback={
        <LoadingState label="Loading shop…" rows={6} className="max-w-wrap container-px py-10" />
      }
    >
      <ShopStorefront slugOrId={value} />
    </Suspense>
  );
}
