"use client";

import { ShoppingBag } from "lucide-react";
import Link from "next/link";

import { cartHref } from "@/features/marketplace/links";
import { cn } from "@/lib/utils";
import { cartItemCount, useCart, useCartHydrated } from "@/stores/cart-store";

/** Header cart button with the number of items as a badge (text, not colour alone). */
export function CartLink({ className }: { className?: string }) {
  const hydrated = useCartHydrated();
  const count = useCart((state) => cartItemCount(state.lines));
  const shown = hydrated ? count : 0;
  return (
    <Link
      href={cartHref}
      aria-label={shown > 0 ? `Cart, ${shown} item${shown === 1 ? "" : "s"}` : "Cart, empty"}
      className={cn(
        "relative inline-flex size-11 items-center justify-center rounded-xl border border-border bg-white text-primary-dark shadow-sm transition hover:bg-surface-2 active:scale-95",
        className,
      )}
    >
      <ShoppingBag aria-hidden="true" className="size-5" />
      {shown > 0 ? (
        <span
          aria-hidden="true"
          className="absolute -top-1.5 -right-1.5 min-w-5 rounded-full bg-primary-dark px-1 text-center text-[11px] leading-5 font-bold text-white tabular-nums ring-2 ring-white"
        >
          {shown > 99 ? "99+" : shown}
        </span>
      ) : null}
    </Link>
  );
}
