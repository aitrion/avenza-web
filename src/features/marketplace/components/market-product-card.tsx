"use client";

import { Avatar } from "@/components/data/avatar";
import { AddToCartButton } from "@/features/cart/components/add-to-cart-button";
import { formatPaise } from "@/lib/format/money";
import type { CartShop } from "@/stores/cart-store";

import { sizeLabel, stockLevel, type MarketProduct } from "../schemas";
import { StockBadge } from "./market-bits";

interface MarketProductCardProps {
  product: MarketProduct;
  shop: CartShop;
  /** False when the shop is browse-only. */
  canOrder: boolean;
}

/**
 * A product on a shop's storefront (jai-mata-di ProductCard layout). No
 * product images in V1: an initials tile toned by category stands in.
 */
export function MarketProductCard({ product, shop, canOrder }: MarketProductCardProps) {
  const level = stockLevel(product);
  const showMrp = product.mrpPaise !== null && product.mrpPaise > product.sellingPricePaise;
  return (
    <li className="group flex h-full flex-col overflow-hidden card-surface transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative flex aspect-[5/3] items-center justify-center bg-linear-to-br from-surface-2 to-white">
        <Avatar
          name={product.name}
          shape="square"
          size="xl"
          toneKey={product.categoryName ?? product.name}
          className="size-20 rounded-2xl text-2xl"
        />
        {product.categoryName ? (
          <span className="absolute top-2 left-2 rounded-lg bg-white/95 px-2 py-0.5 text-xs font-semibold text-muted-foreground shadow-sm">
            {product.categoryName}
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="min-w-0">
          <h3 className="line-clamp-2 text-sm leading-tight font-bold text-foreground sm:text-base">
            {product.name}
          </h3>
          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground sm:text-sm">
            {[product.brand, sizeLabel(product)].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-2">
          <p className="flex items-baseline gap-2">
            <span className="text-lg font-bold text-primary-dark tabular-nums sm:text-xl">
              {formatPaise(product.sellingPricePaise)}
            </span>
            {showMrp && product.mrpPaise !== null ? (
              <span className="text-xs text-muted-foreground tabular-nums">
                <span className="sr-only">MRP </span>
                <s>{formatPaise(product.mrpPaise)}</s>
              </span>
            ) : null}
          </p>
          <StockBadge level={level} />
        </div>
        {canOrder ? (
          <AddToCartButton
            shop={shop}
            product={{
              productId: product.id,
              name: product.name,
              unit: product.unit,
              packSize: product.packSize,
              sellingPricePaise: product.sellingPricePaise,
              mrpPaise: product.mrpPaise,
            }}
            disabled={level === "out"}
          />
        ) : null}
      </div>
    </li>
  );
}
