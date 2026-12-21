"use client";

import { useState } from "react";

import type { Product } from "@/features/catalog/schemas";

import { AdjustStockDialog } from "./adjust-stock-dialog";
import { StockInDialog } from "./stock-in-dialog";

/**
 * One Stock in / Adjust dialog for a whole list: rows call `openStockIn(product)`
 * or `openAdjust(product)` and the page renders `dialogs` once.
 */
export function useStockDialogs(shopId: string, canViewCost: boolean) {
  const [state, setState] = useState<{ kind: "in" | "adjust"; product: Product } | null>(null);
  const onOpenChange = (open: boolean) => {
    if (!open) setState(null);
  };
  const dialogs = state ? (
    state.kind === "in" ? (
      <StockInDialog
        key={`in-${state.product.id}`}
        shopId={shopId}
        product={state.product}
        open
        onOpenChange={onOpenChange}
        canViewCost={canViewCost}
      />
    ) : (
      <AdjustStockDialog
        key={`adjust-${state.product.id}`}
        shopId={shopId}
        product={state.product}
        open
        onOpenChange={onOpenChange}
      />
    )
  ) : null;
  return {
    openStockIn: (product: Product) => setState({ kind: "in", product }),
    openAdjust: (product: Product) => setState({ kind: "adjust", product }),
    dialogs,
  };
}
