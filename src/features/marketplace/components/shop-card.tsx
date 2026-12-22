import { ChevronRight, Package } from "lucide-react";
import Link from "next/link";

import { Avatar } from "@/components/data/avatar";

import { storefrontHref } from "../links";
import { shopPlace, type MarketShop } from "../schemas";
import { FulfilmentBadges, PlaceLine } from "./market-bits";

/** A shop in the PIN code list: name, type, place, pickup/delivery and product count. */
export function ShopCard({ shop }: { shop: MarketShop }) {
  return (
    <li className="h-full">
      <Link
        href={storefrontHref(shop)}
        className="group flex h-full flex-col gap-3 card-surface p-4 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md sm:p-5"
      >
        <div className="flex items-start gap-3">
          <Avatar name={shop.name} size="lg" shape="square" />
          <div className="min-w-0 flex-1">
            <h3 className="text-base leading-snug font-semibold break-words text-foreground group-hover:text-primary-dark">
              {shop.name}
            </h3>
            {shop.businessType ? (
              <p className="text-sm text-muted-foreground">{shop.businessType}</p>
            ) : null}
          </div>
          <ChevronRight
            aria-hidden="true"
            className="mt-1 size-5 shrink-0 text-slate-400 group-hover:text-primary-dark"
          />
        </div>
        <PlaceLine>
          {shop.address.line1 ? `${shop.address.line1}, ` : ""}
          {shopPlace(shop.address)}
        </PlaceLine>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <FulfilmentBadges
            acceptsOrders={shop.acceptsOrders}
            offersDelivery={shop.offersDelivery}
          />
          <span className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground">
            <Package aria-hidden="true" className="size-4" />
            {shop.productCount.toLocaleString("en-IN")} product{shop.productCount === 1 ? "" : "s"}
          </span>
        </div>
      </Link>
    </li>
  );
}
