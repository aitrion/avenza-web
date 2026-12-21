import { z } from "zod";

import { optionalMoneySchema } from "@/features/catalog/schemas";

/* Stock movements, summaries and stock changes (M3 contract). */

function nullable<T extends z.ZodType>(schema: T) {
  return schema.nullish().transform((value) => value ?? null);
}

export const MOVEMENT_TYPES = [
  "opening",
  "stock_in",
  "sale",
  "sale_reversal",
  "order_reserve",
  "order_release",
  "order_fulfil",
  "adjust_damage",
  "adjust_expiry",
  "adjust_count",
  "adjust_other",
  "return",
] as const;
export const movementTypeSchema = z.enum(MOVEMENT_TYPES);
export type MovementType = z.infer<typeof movementTypeSchema>;

/** Human labels for each movement type. */
export const MOVEMENT_TYPE_LABELS: Record<MovementType, string> = {
  opening: "Opening stock",
  stock_in: "Stock in",
  sale: "Sale",
  sale_reversal: "Sale cancelled",
  order_reserve: "Reserved for order",
  order_release: "Order released",
  order_fulfil: "Order fulfilled",
  adjust_damage: "Damaged",
  adjust_expiry: "Expired",
  adjust_count: "Stock count",
  adjust_other: "Other adjustment",
  return: "Return",
};

/** Unknown future types still get a readable label ("new_type" → "New type"). */
export function movementTypeLabel(type: string): string {
  if (type in MOVEMENT_TYPE_LABELS) return MOVEMENT_TYPE_LABELS[type as MovementType];
  const words = type.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export const movementSourceTypeSchema = z.enum([
  "bill",
  "order",
  "adjustment",
  "stock_in",
  "product",
]);

const SOURCE_FALLBACK: Record<z.infer<typeof movementSourceTypeSchema>, string> = {
  bill: "Bill",
  order: "Online order",
  adjustment: "Adjustment",
  stock_in: "Stock received",
  product: "Product created",
};

export const stockMovementSchema = z.object({
  id: z.string().min(1),
  productId: z.string(),
  productName: z.string(),
  // Unknown types are kept as strings so a new type never breaks the list.
  type: z.union([movementTypeSchema, z.string()]),
  availableDelta: z.number().int(),
  reservedDelta: z.number().int(),
  balanceAfter: z.number().int(),
  source: z.object({
    type: z.union([movementSourceTypeSchema, z.string()]),
    id: nullable(z.string()),
    label: nullable(z.string()),
  }),
  reason: nullable(z.string()),
  note: nullable(z.string()),
  actorName: nullable(z.string()),
  createdAt: z.string(),
});
export type StockMovement = z.infer<typeof stockMovementSchema>;

/** "INV/2026-27/00042" when the server labels the source, else a generic word. */
export function movementSourceLabel(movement: Pick<StockMovement, "source">): string {
  if (movement.source.label) return movement.source.label;
  const type = movement.source.type;
  return type in SOURCE_FALLBACK
    ? SOURCE_FALLBACK[type as keyof typeof SOURCE_FALLBACK]
    : movementTypeLabel(type);
}

export const inventorySummarySchema = z.object({
  products: z.number().int(),
  activeProducts: z.number().int(),
  totalUnits: z.number().int(),
  lowStockCount: z.number().int(),
  outOfStockCount: z.number().int(),
  /** At purchase price; null without catalog.cost.view. */
  stockValuePaise: nullable(z.number().int()),
});
export type InventorySummary = z.infer<typeof inventorySummarySchema>;

export interface MovementListParams {
  productId: string;
  type: "all" | MovementType;
  /** "YYYY-MM-DD" or "". */
  from: string;
  to: string;
  page: number;
  pageSize: number;
}

/* -------------------------------------------------------------------------- */
/* Stock in.                                                                  */
/* -------------------------------------------------------------------------- */

export interface StockInBody {
  quantity: number;
  purchasePricePaise?: number;
  batchNo?: string;
  expiryDate?: string;
  note?: string;
}

const quantitySchema = (emptyMessage: string) =>
  z
    .string()
    .trim()
    .min(1, emptyMessage)
    .refine((value) => /^\d{1,9}$/.test(value), "Enter a whole number.")
    .transform(Number);

export const stockInFormSchema = z.object({
  quantity: quantitySchema("Enter how many units arrived.").refine(
    (value) => value > 0,
    "Enter at least 1 unit.",
  ),
  purchasePrice: optionalMoneySchema,
  batchNo: z.string().trim().max(50, "Use at most 50 characters."),
  expiryDate: z.string().refine((value) => value === "" || /^\d{4}-(0[1-9]|1[0-2])$/.test(value), {
    message: "Pick both the month and the year.",
  }),
  note: z.string().trim().max(500, "Use at most 500 characters."),
});
export type StockInFormInput = z.input<typeof stockInFormSchema>;
export type StockInFormOutput = z.output<typeof stockInFormSchema>;

export const EMPTY_STOCK_IN_FORM: StockInFormInput = {
  quantity: "",
  purchasePrice: "",
  batchNo: "",
  expiryDate: "",
  note: "",
};

export function toStockInBody(
  values: StockInFormOutput,
  access: { canViewCost: boolean },
): StockInBody {
  return {
    quantity: values.quantity,
    ...(access.canViewCost && values.purchasePrice !== null
      ? { purchasePricePaise: values.purchasePrice }
      : {}),
    ...(values.batchNo ? { batchNo: values.batchNo } : {}),
    ...(values.expiryDate ? { expiryDate: values.expiryDate } : {}),
    ...(values.note ? { note: values.note } : {}),
  };
}

/* -------------------------------------------------------------------------- */
/* Adjust.                                                                    */
/* -------------------------------------------------------------------------- */

export const ADJUST_REASONS = ["damage", "expiry", "count", "other"] as const;
export type AdjustReason = (typeof ADJUST_REASONS)[number];

export const ADJUST_REASON_LABELS: Record<AdjustReason, string> = {
  damage: "Damaged",
  expiry: "Expired",
  count: "Stock count (set the counted quantity)",
  other: "Other",
};

/** Exactly one of `delta` / `countedQuantity`; `count` uses countedQuantity. */
export type AdjustBody =
  | { reason: "count"; countedQuantity: number; note?: string }
  | { reason: Exclude<AdjustReason, "count">; delta: number; note?: string };

export const adjustFormSchema = z
  .object({
    reason: z.enum(ADJUST_REASONS),
    /** "remove" or "add"; damage and expiry always remove. */
    direction: z.enum(["remove", "add"]),
    quantity: z.string().trim(),
    countedQuantity: z.string().trim(),
    note: z.string().trim().max(500, "Use at most 500 characters."),
  })
  .superRefine((values, context) => {
    if (values.reason === "count") {
      if (!/^\d{1,9}$/.test(values.countedQuantity)) {
        context.addIssue({
          code: "custom",
          path: ["countedQuantity"],
          message: "Enter the number of units you counted (0 or more).",
        });
      }
    } else if (!/^\d{1,9}$/.test(values.quantity) || Number(values.quantity) === 0) {
      context.addIssue({
        code: "custom",
        path: ["quantity"],
        message: "Enter how many units, at least 1.",
      });
    }
    if (values.reason === "other" && values.note === "") {
      context.addIssue({
        code: "custom",
        path: ["note"],
        message: "Say what happened, so the stock history makes sense later.",
      });
    }
  });
export type AdjustFormInput = z.input<typeof adjustFormSchema>;
export type AdjustFormOutput = z.output<typeof adjustFormSchema>;

export const EMPTY_ADJUST_FORM: AdjustFormInput = {
  reason: "damage",
  direction: "remove",
  quantity: "",
  countedQuantity: "",
  note: "",
};

/** Damage and expiry only ever remove stock. */
export function adjustDirection(values: Pick<AdjustFormInput, "reason" | "direction">) {
  return values.reason === "damage" || values.reason === "expiry" ? "remove" : values.direction;
}

/**
 * The change an adjustment makes to `available`, for the preview and the
 * client-side "can't go below 0" check (the server checks again). Null while
 * the input is incomplete.
 */
export function adjustmentChange(values: AdjustFormInput, available: number): number | null {
  if (values.reason === "count") {
    return /^\d{1,9}$/.test(values.countedQuantity.trim())
      ? Number(values.countedQuantity.trim()) - available
      : null;
  }
  if (!/^\d{1,9}$/.test(values.quantity.trim())) return null;
  const quantity = Number(values.quantity.trim());
  return adjustDirection(values) === "remove" ? -quantity : quantity;
}

export function toAdjustBody(values: AdjustFormOutput): AdjustBody {
  const note = values.note ? { note: values.note } : {};
  if (values.reason === "count") {
    return { reason: "count", countedQuantity: Number(values.countedQuantity), ...note };
  }
  const quantity = Number(values.quantity);
  const delta = adjustDirection(values) === "remove" ? -quantity : quantity;
  return { reason: values.reason, delta, ...note };
}

/** `insufficient_stock` details: `{ available }` (and `productId` on bills). */
export const insufficientStockDetailsSchema = z.object({ available: z.number().int() });
