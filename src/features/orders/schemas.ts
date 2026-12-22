import { z } from "zod";

import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/features/billing/schemas";
import { rupeesToPaise } from "@/lib/format/money";

/*
 * Online orders (M6 contract and its binding clarifications in
 * avenza/V1_BUILD_SPEC.md). No payment gateway: the customer pays the shop by
 * UPI, bank transfer or cash and the shop confirms it by hand. Every amount is
 * the server's; the client never computes a payable total.
 */

function nullable<T extends z.ZodType>(schema: T) {
  return schema.nullish().transform((value) => value ?? null);
}

export const ORDER_STATUSES = [
  "placed",
  "accepted",
  "preparing",
  "ready",
  "completed",
  "rejected",
  "cancelled",
  "expired",
] as const;
export const orderStatusSchema = z.enum(ORDER_STATUSES);
export type OrderStatus = z.infer<typeof orderStatusSchema>;

export const PAYMENT_MODES = ["upi", "bank_transfer", "cash"] as const;
export const paymentModeSchema = z.enum(PAYMENT_MODES);
export type PaymentMode = z.infer<typeof paymentModeSchema>;

export const ORDER_PAYMENT_STATUSES = ["pending", "awaiting_confirmation", "paid"] as const;
export const orderPaymentStatusSchema = z.enum(ORDER_PAYMENT_STATUSES);
export type OrderPaymentStatus = z.infer<typeof orderPaymentStatusSchema>;

export const FULFILMENTS = ["pickup", "delivery"] as const;
export const fulfilmentSchema = z.enum(FULFILMENTS);
export type Fulfilment = z.infer<typeof fulfilmentSchema>;

/** UPI transaction ID / UTR / bank reference. */
export const MAX_REFERENCE_LENGTH = 64;

export const orderItemSchema = z.object({
  productId: z.string(),
  name: z.string(),
  unit: z.string(),
  packSize: nullable(z.string()),
  quantity: z.number().int(),
  unitPricePaise: z.number().int(),
  taxRateBps: z.number().int(),
  totalPaise: z.number().int(),
});
export type OrderItem = z.infer<typeof orderItemSchema>;

export const orderTotalsSchema = z.object({
  subtotalPaise: z.number().int(),
  taxPaise: z.number().int(),
  grandTotalPaise: z.number().int(),
});
export type OrderTotals = z.infer<typeof orderTotalsSchema>;

export const orderPaymentSchema = z.object({
  mode: z.union([paymentModeSchema, z.string()]),
  status: z.union([orderPaymentStatusSchema, z.string()]),
  reference: nullable(z.string()),
  /** What the shop finally recorded. */
  method: nullable(z.string()),
  confirmedAt: nullable(z.string()),
  confirmedByName: nullable(z.string()),
  paidAt: nullable(z.string()),
});
export type OrderPayment = z.infer<typeof orderPaymentSchema>;

export const statusHistoryEntrySchema = z.object({
  status: z.union([orderStatusSchema, z.string()]),
  at: z.string(),
  byName: nullable(z.string()),
  note: nullable(z.string()),
});
export type StatusHistoryEntry = z.infer<typeof statusHistoryEntrySchema>;

/**
 * The delivery address is free text in the order body. A structured address
 * (should the API send one) is joined into a single line for display.
 */
const deliveryAddressSchema = z
  .union([z.string(), z.record(z.string(), z.unknown())])
  .nullish()
  .transform((value) => {
    if (value === null || value === undefined) return null;
    if (typeof value === "string") return value;
    const parts = Object.values(value).filter(
      (part): part is string => typeof part === "string" && part.trim() !== "",
    );
    return parts.length ? parts.join(", ") : null;
  });

export const orderSchema = z.object({
  id: z.string().min(1),
  /** "ORD-" + 6-digit per-shop sequence. */
  orderNumber: z.string(),
  shopId: z.string(),
  shopName: z.string(),
  customer: z.object({
    userId: z.string(),
    name: z.string(),
    phone: nullable(z.string()),
    email: z.string(),
  }),
  fulfilment: z.union([fulfilmentSchema, z.string()]),
  deliveryAddress: deliveryAddressSchema,
  items: z.array(orderItemSchema),
  totals: orderTotalsSchema,
  payment: orderPaymentSchema,
  status: z.union([orderStatusSchema, z.string()]),
  statusHistory: z.array(statusHistoryEntrySchema),
  note: nullable(z.string()),
  reservationExpiresAt: nullable(z.string()),
  billId: nullable(z.string()),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Order = z.infer<typeof orderSchema>;

/**
 * POST /orders/preview: Order-shaped, not saved; `id`, `orderNumber`, `status`
 * and `reservationExpiresAt` are null. Only what checkout shows is required.
 */
export const orderPreviewSchema = z.object({
  shopId: z.string(),
  items: z.array(orderItemSchema),
  totals: orderTotalsSchema,
  fulfilment: z.union([fulfilmentSchema, z.string()]),
});
export type OrderPreview = z.infer<typeof orderPreviewSchema>;

export const ORDER_COUNT_STATUSES = [
  "placed",
  "accepted",
  "preparing",
  "ready",
  "completed",
  "rejected",
  "cancelled",
] as const;
export type OrderCountStatus = (typeof ORDER_COUNT_STATUSES)[number];

const count = z
  .number()
  .int()
  .optional()
  .transform((value) => value ?? 0);

/** GET /shops/{shopId}/orders `counts`. */
export const orderCountsSchema = z.object({
  placed: count,
  accepted: count,
  preparing: count,
  ready: count,
  completed: count,
  rejected: count,
  cancelled: count,
});
export type OrderCounts = z.infer<typeof orderCountsSchema>;

/* Request bodies. */

export interface OrderItemInput {
  productId: string;
  quantity: number;
}

export interface CreateOrderBody {
  shopId: string;
  fulfilment: Fulfilment;
  deliveryAddress?: string;
  note?: string;
  items: OrderItemInput[];
  payment: { mode: PaymentMode; reference?: string };
}

export interface ReasonBody {
  reason: string;
}

export interface PaymentReferenceBody {
  reference: string;
}

export interface ConfirmPaymentBody {
  method?: "upi" | "other";
}

export interface PaymentNotReceivedBody {
  note: string;
}

export interface CompleteOrderBody {
  paymentMethod?: PaymentMethod;
  paidPaise?: number;
}

export type ShopOrderStatusFilter = "all" | OrderCountStatus;
export const SHOP_ORDER_STATUS_FILTERS = ["all", ...ORDER_COUNT_STATUSES] as const;

export interface ShopOrderListParams {
  status: ShopOrderStatusFilter;
  q: string;
  page: number;
  pageSize: number;
}

export interface MyOrderListParams {
  status: "all" | OrderStatus;
  page: number;
  pageSize: number;
}

/* Labels. Status is always shown as text with an icon, never colour alone. */

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  placed: "Placed",
  accepted: "Accepted",
  preparing: "Preparing",
  ready: "Ready",
  completed: "Completed",
  rejected: "Rejected",
  cancelled: "Cancelled",
  expired: "Expired",
};

export function orderStatusLabel(status: string): string {
  return ORDER_STATUS_LABELS[status as OrderStatus] ?? status;
}

export const PAYMENT_MODE_LABELS: Record<PaymentMode, string> = {
  upi: "UPI",
  bank_transfer: "Bank transfer",
  cash: "Cash",
};

export function paymentModeLabel(mode: string): string {
  return PAYMENT_MODE_LABELS[mode as PaymentMode] ?? mode;
}

export const ORDER_PAYMENT_STATUS_LABELS: Record<OrderPaymentStatus, string> = {
  pending: "Not paid yet",
  awaiting_confirmation: "Awaiting confirmation",
  paid: "Paid",
};

export function orderPaymentStatusLabel(status: string): string {
  return ORDER_PAYMENT_STATUS_LABELS[status as OrderPaymentStatus] ?? status;
}

export const FULFILMENT_LABELS: Record<Fulfilment, string> = {
  pickup: "Pickup at the shop",
  delivery: "Home delivery",
};

export function fulfilmentLabel(fulfilment: string): string {
  return FULFILMENT_LABELS[fulfilment as Fulfilment] ?? fulfilment;
}

/** "4123…" for long references, so a card stays one line. */
export function shortReference(reference: string, keep = 8): string {
  return reference.length > keep + 1 ? `${reference.slice(0, keep)}…` : reference;
}

/** "UPI · awaiting confirmation · UTR 41235678…" for the shop queue. */
export function paymentSummary(payment: OrderPayment): string {
  const parts = [
    paymentModeLabel(payment.mode),
    orderPaymentStatusLabel(payment.status).toLowerCase(),
  ];
  if (payment.reference) {
    const prefix = payment.mode === "upi" ? "UTR" : "Ref";
    parts.push(`${prefix} ${shortReference(payment.reference)}`);
  }
  if (payment.status === "paid" && payment.method) {
    parts.push(
      `recorded as ${(PAYMENT_METHOD_LABELS[payment.method as PaymentMethod] ?? payment.method).toLowerCase()}`,
    );
  }
  return parts.join(" · ");
}

/* Rules (usability only; the API enforces every transition). */

export const ACTIVE_ORDER_STATUSES: readonly OrderStatus[] = [
  "placed",
  "accepted",
  "preparing",
  "ready",
];
export const FINAL_ORDER_STATUSES: readonly OrderStatus[] = [
  "completed",
  "rejected",
  "cancelled",
  "expired",
];

export function isActiveOrder(order: Pick<Order, "status">): boolean {
  return (ACTIVE_ORDER_STATUSES as readonly string[]).includes(order.status);
}

/** The customer may cancel only while the order is `placed`. */
export function canCustomerCancel(order: Pick<Order, "status">): boolean {
  return order.status === "placed";
}

/** UPI or bank transfer still to be paid: show how to pay and the reference form. */
export function needsDirectPayment(order: Pick<Order, "status" | "payment">): boolean {
  return (
    (order.payment.mode === "upi" || order.payment.mode === "bank_transfer") &&
    order.payment.status !== "paid" &&
    isActiveOrder(order)
  );
}

export type ShopOrderAction =
  | "accept"
  | "reject"
  | "preparing"
  | "ready"
  | "complete"
  | "cancel"
  | "confirm-payment"
  | "payment-not-received";

/**
 * The actions an `order.manage` member sees for an order (D14 state machine):
 * placed → accept | reject; accepted → preparing; preparing → ready;
 * ready → complete; accepted/preparing/ready → cancel. UPI and bank payments
 * can be confirmed while the order is open and not paid; "not received" only
 * once the customer has entered a reference.
 */
export function shopOrderActions(
  order: Pick<Order, "status" | "payment">,
  canManage: boolean,
): ShopOrderAction[] {
  if (!canManage) return [];
  const actions: ShopOrderAction[] = [];
  switch (order.status) {
    case "placed":
      actions.push("accept", "reject");
      break;
    case "accepted":
      actions.push("preparing", "cancel");
      break;
    case "preparing":
      actions.push("ready", "cancel");
      break;
    case "ready":
      actions.push("complete", "cancel");
      break;
    default:
      return [];
  }
  const direct = order.payment.mode === "upi" || order.payment.mode === "bank_transfer";
  if (direct && order.payment.status !== "paid") {
    actions.push("confirm-payment");
    if (order.payment.status === "awaiting_confirmation") actions.push("payment-not-received");
  }
  return actions;
}

/** The method recorded when the shop confirms a UPI or bank payment. */
export function confirmMethodFor(mode: string): "upi" | "other" {
  return mode === "upi" ? "upi" : "other";
}

/** The bill payment method to suggest when completing an order. */
export function defaultCompleteMethod(mode: string): PaymentMethod {
  if (mode === "upi") return "upi";
  if (mode === "bank_transfer") return "other";
  return "cash";
}

/* Forms. */

export const referenceFormSchema = z.object({
  reference: z
    .string()
    .trim()
    .min(4, "Enter the transaction ID or reference (at least 4 characters).")
    .max(MAX_REFERENCE_LENGTH, `Use at most ${MAX_REFERENCE_LENGTH} characters.`),
});
export type ReferenceFormValues = z.infer<typeof referenceFormSchema>;

export const reasonFormSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Give a short reason (at least 3 characters).")
    .max(300, "Use at most 300 characters."),
});
export type ReasonFormValues = z.infer<typeof reasonFormSchema>;

export const noteFormSchema = z.object({
  note: z
    .string()
    .trim()
    .min(3, "Add a short note for the customer (at least 3 characters).")
    .max(300, "Use at most 300 characters."),
});
export type NoteFormValues = z.infer<typeof noteFormSchema>;

/** Complete an order that is not paid yet: method and amount received now. */
export function completeOrderFormSchema(maxPaise: number) {
  return z.object({
    paymentMethod: z.enum(["cash", "upi", "card", "other"]),
    amount: z
      .string()
      .trim()
      .min(1, "Enter the amount received, or 0.")
      .refine((value) => rupeesToPaise(value) !== null, "Enter an amount like 500 or 499.50.")
      .transform((value) => rupeesToPaise(value) ?? 0)
      .refine((paise) => paise <= maxPaise, "The amount can't be more than the order total."),
  });
}
export type CompleteOrderFormInput = z.input<ReturnType<typeof completeOrderFormSchema>>;
export type CompleteOrderFormOutput = z.output<ReturnType<typeof completeOrderFormSchema>>;

/** Checkout form: fulfilment, address, note, payment mode and optional reference. */
export const checkoutFormSchema = z
  .object({
    fulfilment: fulfilmentSchema,
    deliveryAddress: z.string().trim().max(300, "Use at most 300 characters."),
    note: z.string().trim().max(300, "Use at most 300 characters."),
    paymentMode: paymentModeSchema,
    reference: z
      .string()
      .trim()
      .max(MAX_REFERENCE_LENGTH, `Use at most ${MAX_REFERENCE_LENGTH} characters.`),
  })
  .superRefine((values, ctx) => {
    if (values.fulfilment === "delivery" && values.deliveryAddress.length < 10) {
      ctx.addIssue({
        code: "custom",
        path: ["deliveryAddress"],
        message: "Enter the full delivery address (house, street, area).",
      });
    }
  });
export type CheckoutFormValues = z.input<typeof checkoutFormSchema>;
