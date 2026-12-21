"use client";

import { Keyboard, ReceiptText, Save, ScanBarcode } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react";
import { z } from "zod";

import { CardTitle, DashCard } from "@/components/dashboard";
import { useToast } from "@/components/feedback/toast";
import { FormAlert } from "@/components/forms/form-alert";
import { inputClass } from "@/components/forms/text-field";
import { PageHeader } from "@/components/layout/page-header";
import { LoadingState, PermissionDeniedState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { hasPermission, PERMISSIONS } from "@/features/auth/permissions";
import { ProductSearchCombobox } from "@/features/catalog/components/product-search-combobox";
import { useActiveMembership } from "@/hooks/use-active-membership";
import { describeApiError, isApiError } from "@/lib/api";
import { createRequestId } from "@/lib/api/request-id";
import { todayIsoDate } from "@/lib/format/date";
import { cn } from "@/lib/utils";

import { useBillPreview, useCreateBillMutation } from "../../hooks";
import { billHref, billsHref } from "../../links";
import {
  DUE_NEEDS_CUSTOMER,
  EMPTY_DRAFT,
  hasProblems,
  inputProblems,
  posReducer,
  provisionalSubtotal,
  resolvePaidPaise,
  saveProblems,
  toBillBody,
  type PosAccess,
} from "../../pos-draft";
import type { BillItem } from "../../schemas";
import { CustomerPicker } from "./customer-picker";
import { DiscountEditor } from "./discount-editor";
import { LineItems } from "./line-items";
import { PaymentPanel } from "./payment-panel";
import { TotalsPanel } from "./totals-panel";

export const POS_SEARCH_ID = "pos-product-search";

const stockErrorSchema = z.object({ productId: z.string(), available: z.number().int() });

/** `insufficient_stock` details: one `{productId, available}` or a list of them. */
function stockErrorsFrom(details: unknown): Record<string, number> {
  const list = Array.isArray(details) ? details : [details];
  const out: Record<string, number> = {};
  for (const item of list) {
    const parsed = stockErrorSchema.safeParse(item);
    if (parsed.success) out[parsed.data.productId] = parsed.data.available;
  }
  return out;
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName.toUpperCase())
  );
}

/**
 * /business/[shopId]/bills/new: the POS bill form (jai-mata-di admin bill
 * page). Scan or search products, pick the customer, set discount and payment;
 * the totals are always the server's preview. Saving sends one Idempotency-Key
 * per attempt (reused on retry), then opens the saved bill ready to print.
 */
export function BillForm({ shopId }: { shopId: string }) {
  const router = useRouter();
  const { notify } = useToast();
  const { membership, memberships } = useActiveMembership();
  const can = (permission: string) => hasPermission(membership, permission);
  const access: PosAccess = {
    canDiscount: can(PERMISSIONS.billDiscount),
    canSetDate: can(PERMISSIONS.billViewAll),
  };

  const [draft, dispatch] = useReducer(posReducer, EMPTY_DRAFT);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [stockErrors, setStockErrors] = useState<Record<string, number>>({});
  const [saveError, setSaveError] = useState<{ message: string; requestId?: string } | null>(null);
  /** Save was pressed while the totals were refreshing: save once they are current. */
  const [saveQueued, setSaveQueued] = useState(false);
  /** The Idempotency-Key of the current save attempt and the body it was sent with. */
  const attempt = useRef<{ key: string; bodyJson: string } | null>(null);
  const create = useCreateBillMutation(shopId);
  const today = todayIsoDate();

  const inputs = inputProblems(draft, access);
  const previewBlocked =
    Boolean(inputs.empty || inputs.discount) || Object.keys(inputs.lines).length > 0;
  const preview = useBillPreview(
    shopId,
    toBillBody(draft, access, { paidPaise: 0, today, includeNotes: false }),
    !previewBlocked && can(PERMISSIONS.billCreate),
  );
  const grandTotal = preview.data?.totals.grandTotalPaise ?? null;
  const problems = saveProblems(draft, access, grandTotal);
  const previewItems = new Map<string, BillItem>(
    (preview.data?.items ?? []).map((item) => [item.productId, item]),
  );

  useEffect(() => {
    if (!highlight) return;
    const timer = setTimeout(() => setHighlight(null), 1200);
    return () => clearTimeout(timer);
  }, [highlight]);

  async function save() {
    setSubmitted(true);
    setSaveError(null);
    setSaveQueued(false);
    if (create.isPending) return;
    if (hasProblems(problems)) return;
    if (!preview.isCurrent || grandTotal === null) {
      if (preview.isUpdating) {
        setSaveQueued(true);
        return;
      }
      setSaveError({ message: "The total is still updating. Try again in a moment." });
      return;
    }
    const paidPaise = resolvePaidPaise(draft, grandTotal) ?? 0;
    const body = toBillBody(draft, access, { paidPaise, today });
    const bodyJson = JSON.stringify(body);
    // Same bill as the failed attempt: reuse its key so the server can't save it twice.
    const key = attempt.current?.bodyJson === bodyJson ? attempt.current.key : createRequestId();
    attempt.current = { key, bodyJson };
    try {
      const bill = await create.mutateAsync({ body, idempotencyKey: key });
      attempt.current = null;
      dispatch({ type: "reset" });
      setSubmitted(false);
      setStockErrors({});
      notify(`Bill ${bill.invoiceNumber} saved.`);
      router.push(`${billHref(shopId, bill.id)}?saved=1` as Route);
    } catch (caught) {
      if (isApiError(caught) && caught.code === "insufficient_stock") {
        const errors = stockErrorsFrom(caught.details);
        setStockErrors(errors);
        setSaveError({
          message:
            Object.keys(errors).length > 0
              ? "Some items don't have enough stock. Lower the highlighted quantities."
              : describeApiError(caught).message,
        });
        return;
      }
      if (isApiError(caught) && caught.code === "idempotency_key_reused") {
        attempt.current = null;
      }
      const info = describeApiError(caught, { customer_required_for_due: DUE_NEEDS_CUSTOMER });
      setSaveError({
        message: info.message,
        ...(info.requestId ? { requestId: info.requestId } : {}),
      });
    }
  }

  const onSaveShortcut = useEffectEvent(() => void save());

  // A queued save runs once the totals stop updating: save() then either goes
  // ahead (totals current) or reports why it can't, and clears the queue.
  const runQueuedSave = useEffectEvent(() => void save());
  const queuedSaveReady = saveQueued && !preview.isUpdating;

  useEffect(() => {
    if (!queuedSaveReady) return;
    const timer = setTimeout(runQueuedSave, 0);
    return () => clearTimeout(timer);
  }, [queuedSaveReady]);

  const focusSearch = useEffectEvent(() => {
    document.getElementById(POS_SEARCH_ID)?.focus();
  });

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        onSaveShortcut();
        return;
      }
      if (event.key === "F2" || (event.key === "/" && !isTypingTarget(event.target))) {
        event.preventDefault();
        focusSearch();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (memberships === undefined) return <LoadingState label="Loading shop…" rows={6} />;
  if (!membership || !can(PERMISSIONS.billCreate)) {
    return (
      <PermissionDeniedState
        title="You can't create bills in this shop"
        description="Ask the shop owner for billing access."
        action={
          <Button asChild variant="outline">
            <Link href={`/business/${shopId}` as Route}>Back to the dashboard</Link>
          </Button>
        }
      />
    );
  }

  function clearStockError(productId: string) {
    if (stockErrors[productId] === undefined) return;
    const next = { ...stockErrors };
    delete next[productId];
    setStockErrors(next);
  }

  const lineProblems = submitted
    ? problems.lines
    : Object.fromEntries(
        Object.entries(problems.lines).filter(([key]) => {
          const line = draft.lines.find((item) => item.key === key);
          return line ? line.priceInput !== null : false;
        }),
      );
  const previewError = preview.error ? describeApiError(preview.error).message : null;
  const canSave = draft.lines.length > 0 && !create.isPending && !saveQueued;

  return (
    <div className="space-y-5">
      <PageHeader
        icon={ScanBarcode}
        title="New bill"
        description={membership.shopName}
        actions={
          <Button asChild variant="outline">
            <Link href={billsHref(shopId)}>
              <ReceiptText aria-hidden="true" />
              Bills
            </Link>
          </Button>
        }
      />

      <form
        noValidate
        aria-label="New bill"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
        className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,24rem)] lg:items-start"
      >
        <div className="min-w-0 space-y-5">
          <DashCard>
            <CardTitle title="Items" hint="Scan a barcode or search by name or SKU" />
            <div className="mt-4 space-y-4">
              <ProductSearchCombobox
                id={POS_SEARCH_ID}
                shopId={shopId}
                size="lg"
                autoFocus
                hideLabel
                label="Add a product"
                onSelect={(product) => {
                  dispatch({ type: "addProduct", product });
                  setHighlight(product.id);
                  clearStockError(product.id);
                }}
              />
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Keyboard aria-hidden="true" className="size-3.5" />
                <span>
                  <kbd className="rounded border px-1 font-mono">F2</kbd> or{" "}
                  <kbd className="rounded border px-1 font-mono">/</kbd> search ·{" "}
                  <kbd className="rounded border px-1 font-mono">Enter</kbd> add ·{" "}
                  <kbd className="rounded border px-1 font-mono">Ctrl</kbd>+
                  <kbd className="rounded border px-1 font-mono">Enter</kbd> save
                </span>
              </p>
              <LineItems
                lines={draft.lines}
                previewItems={previewItems}
                stale={!preview.isCurrent}
                canEditPrice={access.canDiscount}
                problems={lineProblems}
                stockErrors={stockErrors}
                highlightKey={highlight}
                onQuantity={(key, quantity) => {
                  dispatch({ type: "setQuantity", key, quantity });
                  clearStockError(key);
                }}
                onFree={(key, freeQuantity) => {
                  dispatch({ type: "setFree", key, freeQuantity });
                  clearStockError(key);
                }}
                onPrice={(key, priceInput) => dispatch({ type: "setPrice", key, priceInput })}
                onRemove={(key) => {
                  dispatch({ type: "removeLine", key });
                  clearStockError(key);
                }}
              />
              {submitted && problems.empty ? (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {problems.empty}
                </p>
              ) : null}
            </div>
          </DashCard>

          <DashCard>
            <CardTitle title="Customer" hint="Needed for a bill with an amount due" />
            <div className="mt-4">
              <CustomerPicker
                shopId={shopId}
                value={draft.customer}
                onChange={(customer) => dispatch({ type: "setCustomer", customer })}
                canSearch={can(PERMISSIONS.customerView)}
                canCreate={can(PERMISSIONS.customerCreate)}
                walkinPhoneError={inputs.walkinPhone}
                customerError={problems.customer}
              />
            </div>
          </DashCard>

          <DashCard>
            <CardTitle title="Bill details" />
            <div className={cn("mt-4 grid gap-4", access.canSetDate && "sm:grid-cols-[12rem_1fr]")}>
              {access.canSetDate ? (
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="bill-date" className="text-sm font-semibold">
                    Bill date
                  </label>
                  <input
                    id="bill-date"
                    type="date"
                    max={today}
                    value={draft.billDate || today}
                    onChange={(event) =>
                      dispatch({ type: "setBillDate", billDate: event.target.value })
                    }
                    className={cn(inputClass, "h-11")}
                  />
                </div>
              ) : null}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="bill-notes" className="text-sm font-semibold">
                  Notes <span className="font-normal text-muted-foreground">(optional)</span>
                </label>
                <input
                  id="bill-notes"
                  value={draft.notes}
                  maxLength={500}
                  autoComplete="off"
                  onChange={(event) => dispatch({ type: "setNotes", notes: event.target.value })}
                  className={cn(inputClass, "h-11")}
                />
              </div>
            </div>
          </DashCard>
        </div>

        <aside aria-label="Total and payment" className="space-y-4 lg:sticky lg:top-20">
          <DashCard className="space-y-5">
            <TotalsPanel
              preview={preview.data}
              updating={preview.isUpdating}
              provisionalPaise={provisionalSubtotal(draft, access)}
              hasLines={draft.lines.length > 0}
              error={previewError}
            />
            {access.canDiscount ? (
              <DiscountEditor
                value={draft.discount}
                onChange={(discount) => dispatch({ type: "setDiscount", discount })}
                serverDiscountPaise={preview.data?.totals.discountPaise ?? null}
                error={inputs.discount}
              />
            ) : null}
            <PaymentPanel
              draft={draft}
              onChange={(payment) => dispatch({ type: "setPayment", payment })}
              grandTotalPaise={grandTotal}
              error={problems.paid}
            />
            {saveError ? (
              <FormAlert title="The bill wasn't saved">
                {saveError.message}
                {saveError.requestId ? (
                  <span className="mt-1 block text-xs text-muted-foreground">
                    Reference: {saveError.requestId}
                  </span>
                ) : null}
              </FormAlert>
            ) : null}
            <Button
              type="submit"
              size="xl"
              className="w-full"
              disabled={!canSave}
              aria-busy={create.isPending || saveQueued || undefined}
              aria-keyshortcuts="Control+Enter Meta+Enter"
            >
              <Save aria-hidden="true" />
              {create.isPending || saveQueued ? "Saving bill…" : "Save bill"}
            </Button>
          </DashCard>
        </aside>
      </form>
    </div>
  );
}
