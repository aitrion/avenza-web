"use client";

import { ArrowRight, Info, ShoppingBag, Store, Trash2 } from "lucide-react";
import Link from "next/link";

import { Avatar } from "@/components/data/avatar";
import { EmptyState, LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { checkoutHref, shopsHref, storefrontHref } from "@/features/marketplace/links";
import { sizeLabel } from "@/features/marketplace/schemas";
import { formatPaise } from "@/lib/format/money";
import {
  cartItemCount,
  estimatedSubtotalPaise,
  MAX_LINE_QUANTITY,
  useCart,
  useCartHydrated,
  type CartLine,
} from "@/stores/cart-store";

import { QuantityStepper } from "./quantity-stepper";

/**
 * /cart: the single-shop cart. Prices are what the shop showed when each item
 * was added, so the sum is labelled an estimate; checkout shows the shop's
 * current prices, tax and total from the server.
 */
export function CartView() {
  const hydrated = useCartHydrated();
  const shop = useCart((state) => state.shop);
  const lines = useCart((state) => state.lines);
  const setQuantity = useCart((state) => state.setQuantity);
  const remove = useCart((state) => state.remove);
  const clear = useCart((state) => state.clear);

  if (!hydrated) return <LoadingState label="Loading your cart…" rows={4} />;
  if (!shop || lines.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Your cart is empty"
        description="Find a shop near you and add what you need. You can order from one shop at a time."
        action={
          <Button asChild size="lg">
            <Link href={shopsHref}>
              <Store aria-hidden="true" />
              Find shops
            </Link>
          </Button>
        }
      />
    );
  }

  const items = cartItemCount(lines);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <section aria-labelledby="cart-lines-title" className="card-surface">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-4 sm:p-5">
          <div className="min-w-0">
            <h2 id="cart-lines-title" className="text-base font-semibold">
              From{" "}
              <Link href={storefrontHref(shop)} className="text-primary-dark hover:underline">
                {shop.name}
              </Link>
            </h2>
            <p className="text-sm text-muted-foreground">
              {items} item{items === 1 ? "" : "s"} · up to {MAX_LINE_QUANTITY} of each
            </p>
          </div>
          <Button type="button" variant="ghost" onClick={() => clear()}>
            <Trash2 aria-hidden="true" />
            Empty cart
          </Button>
        </div>
        <ul className="divide-y divide-slate-100" aria-label="Items in your cart">
          {lines.map((line) => (
            <CartLineRow
              key={line.productId}
              line={line}
              onQuantity={(quantity) => setQuantity(line.productId, quantity)}
              onRemove={() => remove(line.productId)}
            />
          ))}
        </ul>
      </section>

      <aside aria-label="Cart summary" className="card-surface p-4 sm:p-5 lg:sticky lg:top-28">
        <dl className="flex items-baseline justify-between gap-3">
          <dt className="text-sm text-muted-foreground">Estimated total</dt>
          <dd className="text-xl font-bold tabular-nums">
            {formatPaise(estimatedSubtotalPaise(lines))}
          </dd>
        </dl>
        <p className="mt-2 flex items-start gap-2 rounded-xl bg-sky-50 p-3 text-sm text-sky-900">
          <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          Prices are estimates from when you added each item. Checkout shows the shop&apos;s current
          prices, tax and the final total before you place the order.
        </p>
        <Button asChild size="xl" className="mt-4 w-full">
          <Link href={checkoutHref}>
            Go to checkout
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
        <Button asChild variant="outline" size="lg" className="mt-2 w-full">
          <Link href={storefrontHref(shop)}>Add more from {shop.name}</Link>
        </Button>
      </aside>
    </div>
  );
}

function CartLineRow({
  line,
  onQuantity,
  onRemove,
}: {
  line: CartLine;
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
}) {
  return (
    <li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <Avatar name={line.name} shape="square" size="lg" />
        <div className="min-w-0">
          <p className="font-semibold break-words text-foreground">{line.name}</p>
          <p className="text-sm text-muted-foreground">
            {sizeLabel(line)} · {formatPaise(line.unitPricePaise)} each (estimate)
          </p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 sm:justify-end">
        <QuantityStepper
          label={`Quantity of ${line.name}`}
          value={line.quantity}
          onChange={onQuantity}
        />
        <p className="w-24 text-right font-semibold tabular-nums">
          {formatPaise(line.unitPricePaise * line.quantity)}
        </p>
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          onClick={onRemove}
          aria-label={`Remove ${line.name}`}
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
}
