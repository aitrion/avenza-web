import type { Product } from "@/features/catalog/schemas";
import type { ShopCustomer } from "@/features/customers/schemas";
import { percentToBps } from "@/lib/constants/gst";
import { rupeesToPaise } from "@/lib/format/money";
import { normalisePhoneInput, PHONE_PATTERN } from "@/validations/common";

import type { CreateBillBody, DiscountType, PaymentMethod } from "./schemas";

/**
 * The POS bill being built: client state only (no server data is copied here
 * except the picked product and customer snapshots the lines and header need).
 * Totals are never computed from it: the server's preview is the authority.
 */

export interface DraftLine {
  /** One line per product: scanning it again raises the quantity. */
  key: string;
  product: Product;
  quantity: number;
  freeQuantity: number;
  /** Rupees text when the price was changed (needs bill.discount); null = the product's price. */
  priceInput: string | null;
}

export type DraftCustomer =
  { kind: "walkin"; name: string; phone: string } | { kind: "existing"; customer: ShopCustomer };

export interface PosDraft {
  customer: DraftCustomer;
  lines: DraftLine[];
  /** `input` is rupees for "amount", percent for "percent"; "" = no discount. */
  discount: { type: DiscountType; input: string };
  /** "full" follows the server's grand total; "custom" uses `paidInput` (rupees). */
  payment: { method: PaymentMethod; mode: "full" | "custom"; paidInput: string };
  /** "" = today (the server's default). */
  billDate: string;
  notes: string;
}

export const EMPTY_DRAFT: PosDraft = {
  customer: { kind: "walkin", name: "", phone: "" },
  lines: [],
  discount: { type: "amount", input: "" },
  payment: { method: "cash", mode: "full", paidInput: "" },
  billDate: "",
  notes: "",
};

export type PosAction =
  | { type: "addProduct"; product: Product }
  | { type: "setQuantity"; key: string; quantity: number }
  | { type: "setFree"; key: string; freeQuantity: number }
  | { type: "setPrice"; key: string; priceInput: string | null }
  | { type: "removeLine"; key: string }
  | { type: "setCustomer"; customer: DraftCustomer }
  | { type: "setDiscount"; discount: PosDraft["discount"] }
  | { type: "setPayment"; payment: Partial<PosDraft["payment"]> }
  | { type: "setBillDate"; billDate: string }
  | { type: "setNotes"; notes: string }
  | { type: "reset" };

const MAX_QUANTITY = 99_999;

function clampCount(value: number, min: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(MAX_QUANTITY, Math.max(min, Math.floor(value)));
}

function updateLine(draft: PosDraft, key: string, patch: Partial<DraftLine>): PosDraft {
  return {
    ...draft,
    lines: draft.lines.map((line) => (line.key === key ? { ...line, ...patch } : line)),
  };
}

export function posReducer(draft: PosDraft, action: PosAction): PosDraft {
  switch (action.type) {
    case "addProduct": {
      const existing = draft.lines.find((line) => line.key === action.product.id);
      if (existing) {
        return updateLine(draft, existing.key, {
          quantity: clampCount(existing.quantity + 1, 1),
          product: action.product,
        });
      }
      return {
        ...draft,
        lines: [
          ...draft.lines,
          {
            key: action.product.id,
            product: action.product,
            quantity: 1,
            freeQuantity: 0,
            priceInput: null,
          },
        ],
      };
    }
    case "setQuantity":
      // 0 is allowed while typing; the form asks for at least 1 before saving.
      return updateLine(draft, action.key, { quantity: clampCount(action.quantity, 0) });
    case "setFree":
      return updateLine(draft, action.key, { freeQuantity: clampCount(action.freeQuantity, 0) });
    case "setPrice":
      return updateLine(draft, action.key, { priceInput: action.priceInput });
    case "removeLine":
      return { ...draft, lines: draft.lines.filter((line) => line.key !== action.key) };
    case "setCustomer":
      return { ...draft, customer: action.customer };
    case "setDiscount":
      return { ...draft, discount: action.discount };
    case "setPayment":
      return { ...draft, payment: { ...draft.payment, ...action.payment } };
    case "setBillDate":
      return { ...draft, billDate: action.billDate };
    case "setNotes":
      return { ...draft, notes: action.notes };
    case "reset":
      return EMPTY_DRAFT;
    default:
      return draft;
  }
}

/* -------------------------------------------------------------------------- */
/* Draft → request body.                                                      */
/* -------------------------------------------------------------------------- */

export interface PosAccess {
  /** bill.discount: bill discount and item price changes. */
  canDiscount: boolean;
  /** bill.view_all: may back-date a bill. */
  canSetDate: boolean;
}

const PERCENT_INPUT = /^(\d{1,3})(\.\d{1,2})?$/;

/** The discount as the API wants it, `null` for none, or "invalid". */
export function parseDiscount(
  discount: PosDraft["discount"],
): { type: DiscountType; value: number } | null | "invalid" {
  const input = discount.input.trim();
  if (input === "") return null;
  if (discount.type === "amount") {
    const paise = rupeesToPaise(input);
    if (paise === null) return "invalid";
    return paise > 0 ? { type: "amount", value: paise } : null;
  }
  if (!PERCENT_INPUT.test(input)) return "invalid";
  const percent = Number(input);
  if (percent > 100) return "invalid";
  const bps = percentToBps(percent);
  return bps > 0 ? { type: "percent", value: bps } : null;
}

/** A changed unit price in paise, `undefined` when unchanged, or "invalid". */
export function parseLinePrice(line: DraftLine): number | undefined | "invalid" {
  if (line.priceInput === null) return undefined;
  const paise = rupeesToPaise(line.priceInput);
  if (paise === null) return "invalid";
  return paise === line.product.sellingPricePaise ? undefined : paise;
}

/** The walk-in phone, normalised; "" when blank, or "invalid". */
export function parseWalkinPhone(phone: string): string {
  const value = normalisePhoneInput(phone.trim());
  if (value === "") return "";
  return PHONE_PATTERN.test(value) ? value : "invalid";
}

/** True when the draft has a saved shop customer (needed for a due). */
export function hasShopCustomer(draft: PosDraft): boolean {
  return draft.customer.kind === "existing";
}

/**
 * The create/preview body. `paidPaise` is the amount the customer pays now;
 * previews send 0 because the paid amount depends on the total being
 * previewed. Fields the caller may not use (discount, prices, bill date) are
 * never sent without the permission.
 */
export function toBillBody(
  draft: PosDraft,
  access: PosAccess,
  options: { paidPaise: number; today: string; includeNotes?: boolean },
): CreateBillBody {
  const body: CreateBillBody = {
    items: draft.lines.map((line) => {
      const price = access.canDiscount ? parseLinePrice(line) : undefined;
      return {
        productId: line.product.id,
        quantity: line.quantity,
        ...(line.freeQuantity > 0 ? { freeQuantity: line.freeQuantity } : {}),
        ...(typeof price === "number" ? { unitPricePaise: price } : {}),
      };
    }),
    payment: { method: draft.payment.method, paidPaise: options.paidPaise },
  };

  if (draft.customer.kind === "existing") {
    body.customer = { shopCustomerId: draft.customer.customer.id };
  } else {
    const name = draft.customer.name.trim();
    const phone = parseWalkinPhone(draft.customer.phone);
    const validPhone = phone !== "" && phone !== "invalid" ? phone : "";
    if (name || validPhone) {
      body.customer = {
        name: name || "Walk-in customer",
        ...(validPhone ? { phone: validPhone } : {}),
      };
    }
  }

  if (access.canDiscount) {
    const discount = parseDiscount(draft.discount);
    if (discount && discount !== "invalid") body.discount = discount;
  }
  if (access.canSetDate && draft.billDate && draft.billDate !== options.today) {
    body.billDate = draft.billDate;
  }
  if (options.includeNotes !== false && draft.notes.trim()) body.notes = draft.notes.trim();
  return body;
}

/* -------------------------------------------------------------------------- */
/* Checks before saving (usability; the server validates again).              */
/* -------------------------------------------------------------------------- */

export interface DraftProblems {
  /** Problems that stop the preview too (the body would be invalid). */
  lines: Record<string, string>;
  discount?: string;
  walkinPhone?: string;
  paid?: string;
  /** Mirrors the server's customer_required_for_due. */
  customer?: string;
  empty?: string;
}

export const DUE_NEEDS_CUSTOMER =
  "A bill with an amount due needs a saved customer, so the due goes to their khata. Select or add the customer, or take the full amount.";

/** Problems that make the body itself invalid: no preview is requested while any exist. */
export function inputProblems(draft: PosDraft, access: PosAccess): DraftProblems {
  const problems: DraftProblems = { lines: {} };
  if (draft.lines.length === 0) problems.empty = "Add at least one product.";
  for (const line of draft.lines) {
    if (line.quantity < 1) problems.lines[line.key] = "Enter a quantity of 1 or more.";
    else if (access.canDiscount && parseLinePrice(line) === "invalid") {
      problems.lines[line.key] = "Enter a price like 120 or 120.50.";
    }
  }
  if (access.canDiscount && parseDiscount(draft.discount) === "invalid") {
    problems.discount =
      draft.discount.type === "percent"
        ? "Enter a percentage between 0 and 100."
        : "Enter an amount like 50 or 49.50.";
  }
  if (draft.customer.kind === "walkin" && parseWalkinPhone(draft.customer.phone) === "invalid") {
    problems.walkinPhone = "Enter a 10-digit mobile number or +91…";
  }
  return problems;
}

/** The paid amount in paise for the current draft and the server's grand total. */
export function resolvePaidPaise(draft: PosDraft, grandTotalPaise: number): number | null {
  if (draft.payment.mode === "full") return grandTotalPaise;
  const input = draft.payment.paidInput.trim();
  if (input === "") return 0;
  return rupeesToPaise(input);
}

/** Every problem, including the payment ones that need the server's grand total. */
export function saveProblems(
  draft: PosDraft,
  access: PosAccess,
  grandTotalPaise: number | null,
): DraftProblems {
  const problems = inputProblems(draft, access);
  if (grandTotalPaise === null) return problems;
  const paid = resolvePaidPaise(draft, grandTotalPaise);
  if (paid === null) problems.paid = "Enter an amount like 500 or 499.50.";
  else if (paid > grandTotalPaise) problems.paid = "The amount paid can't be more than the total.";
  else if (paid < grandTotalPaise && !hasShopCustomer(draft))
    problems.customer = DUE_NEEDS_CUSTOMER;
  return problems;
}

export function hasProblems(problems: DraftProblems): boolean {
  return (
    Object.keys(problems.lines).length > 0 ||
    Boolean(
      problems.discount ||
      problems.walkinPhone ||
      problems.paid ||
      problems.customer ||
      problems.empty,
    )
  );
}

/** The payment status the server will record for `paid` against `total` (display only). */
export function expectedPaymentStatus(
  paidPaise: number,
  grandTotalPaise: number,
): "paid" | "partial" | "pending" {
  if (paidPaise >= grandTotalPaise) return "paid";
  return paidPaise <= 0 ? "pending" : "partial";
}

/**
 * A provisional running sum (price × quantity, before discount and tax), shown
 * only while the first server preview loads and always labelled as an estimate.
 */
export function provisionalSubtotal(draft: PosDraft, access: PosAccess): number {
  return draft.lines.reduce((sum, line) => {
    const price = access.canDiscount ? parseLinePrice(line) : undefined;
    const unit = typeof price === "number" ? price : line.product.sellingPricePaise;
    return sum + unit * Math.max(0, line.quantity);
  }, 0);
}
