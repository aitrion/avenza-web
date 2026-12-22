import { z } from "zod";

import type { PaymentOptions } from "@/features/marketplace/schemas";
import { isApiError } from "@/lib/api";
import type { CartLine } from "@/stores/cart-store";

import type { CheckoutFormValues, CreateOrderBody, PaymentMode } from "./schemas";

/**
 * The payment modes a shop really offers: switched on *and* filled in (the
 * server already filters; this guards the UI against a half-configured mode).
 * Order: UPI, bank transfer, cash.
 */
export function availablePaymentModes(options: PaymentOptions): PaymentMode[] {
  const modes: PaymentMode[] = [];
  if (options.acceptUpi && (options.upiId || options.qrImageUrl)) modes.push("upi");
  if (options.acceptBankTransfer && options.bank) modes.push("bank_transfer");
  if (options.acceptCash) modes.push("cash");
  return modes;
}

/** A problem the server reported for one cart line. */
export type LineIssue = { kind: "stock"; available: number | null } | { kind: "unavailable" };

const stockDetailSchema = z.object({
  productId: z.string(),
  available: z.number().int().nonnegative().optional(),
});
const unavailableDetailSchema = z.object({ productId: z.string() });

/**
 * Per-line problems from `insufficient_stock` (details `{productId, available?}`,
 * `available` only when fewer than requested) and `product_unavailable`
 * (details `{productId}`). Either may be one object or a list.
 */
export function lineIssuesFrom(error: unknown): Record<string, LineIssue> {
  if (!isApiError(error)) return {};
  const list = Array.isArray(error.details) ? error.details : [error.details];
  const issues: Record<string, LineIssue> = {};
  if (error.code === "insufficient_stock") {
    for (const item of list) {
      const parsed = stockDetailSchema.safeParse(item);
      if (parsed.success) {
        issues[parsed.data.productId] = {
          kind: "stock",
          available: parsed.data.available ?? null,
        };
      }
    }
  } else if (error.code === "product_unavailable") {
    for (const item of list) {
      const parsed = unavailableDetailSchema.safeParse(item);
      if (parsed.success) issues[parsed.data.productId] = { kind: "unavailable" };
    }
  }
  return issues;
}

/** Whether the checkout form has what a preview needs. */
export function canPreview(values: CheckoutFormValues): boolean {
  if (values.fulfilment === "delivery") return values.deliveryAddress.trim().length >= 10;
  return true;
}

/**
 * The POST /orders (and /orders/preview) body. The preview leaves out the note
 * and the payment reference, which don't change the totals, so typing them
 * doesn't refetch prices.
 */
export function toOrderBody(
  shopId: string,
  lines: readonly CartLine[],
  values: CheckoutFormValues,
  { forPreview }: { forPreview: boolean },
): CreateOrderBody {
  const address = values.deliveryAddress.trim();
  const note = values.note.trim();
  const reference = values.reference.trim();
  return {
    shopId,
    fulfilment: values.fulfilment,
    ...(values.fulfilment === "delivery" && address ? { deliveryAddress: address } : {}),
    ...(!forPreview && note ? { note } : {}),
    items: lines.map((line) => ({ productId: line.productId, quantity: line.quantity })),
    payment: {
      mode: values.paymentMode,
      ...(!forPreview && reference && values.paymentMode !== "cash" ? { reference } : {}),
    },
  };
}
