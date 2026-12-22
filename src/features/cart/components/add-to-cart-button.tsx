"use client";

import { Check, ShoppingBag } from "lucide-react";
import { useState } from "react";

import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { useToast } from "@/components/feedback/toast";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MAX_LINE_QUANTITY, useCart, type CartProduct, type CartShop } from "@/stores/cart-store";

interface AddToCartButtonProps {
  shop: CartShop;
  product: CartProduct;
  disabled?: boolean;
  className?: string;
}

/**
 * Adds a product to the single-shop cart. A product from another shop asks
 * first: "Replace the cart?" (one shop per order, D14).
 */
export function AddToCartButton({ shop, product, disabled, className }: AddToCartButtonProps) {
  const { notify } = useToast();
  const add = useCart((state) => state.add);
  const replace = useCart((state) => state.replace);
  const cartShopName = useCart((state) => state.shop?.name ?? "another shop");
  const inCart = useCart(
    (state) => state.lines.find((line) => line.productId === product.productId)?.quantity ?? 0,
  );
  const [confirming, setConfirming] = useState(false);

  function onAdd() {
    const result = add(shop, product);
    if (result === "other-shop") setConfirming(true);
    else if (result === "at-limit") {
      notify(`You can order up to ${MAX_LINE_QUANTITY} of one item.`, { tone: "error" });
    } else notify(`${product.name} added to your cart.`);
  }

  return (
    <>
      <Button
        type="button"
        size="lg"
        onClick={onAdd}
        disabled={disabled}
        aria-label={
          inCart > 0
            ? `Add another ${product.name} (${inCart} in cart)`
            : `Add ${product.name} to cart`
        }
        className={cn("w-full", className)}
      >
        {inCart > 0 ? <Check aria-hidden="true" /> : <ShoppingBag aria-hidden="true" />}
        {inCart > 0 ? `In cart (${inCart}) · Add 1` : "Add to cart"}
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Start a new cart?"
        description={`Your cart has items from ${cartShopName}. An order can only come from one shop, so adding this empties your current cart.`}
        confirmLabel={`Replace with ${shop.name}`}
        onConfirm={() => {
          replace(shop, product);
          setConfirming(false);
          notify(`New cart started at ${shop.name}.`);
        }}
      />
    </>
  );
}
