"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import {
  Banknote,
  Building2,
  CircleAlert,
  Loader2,
  ShoppingBag,
  Smartphone,
  Store,
  Trash2,
  Truck,
  type LucideIcon,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useForm, useWatch, type UseFormRegisterReturn } from "react-hook-form";

import { Avatar } from "@/components/data/avatar";
import { useToast } from "@/components/feedback/toast";
import { FormAlert } from "@/components/forms/form-alert";
import { TextField } from "@/components/forms/text-field";
import { TextareaField } from "@/components/forms/textarea-field";
import { EmptyState, LoadingState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { myOrderHref } from "@/features/account/links";
import { QuantityStepper } from "@/features/cart/components/quantity-stepper";
import { cartHref, shopsHref, storefrontHref } from "@/features/marketplace/links";
import { marketplaceQueries } from "@/features/marketplace/queries";
import {
  sizeLabel,
  type MarketShopDetail,
  type PaymentOptions,
} from "@/features/marketplace/schemas";
import { describeApiError, isApiError } from "@/lib/api";
import { createRequestId } from "@/lib/api/request-id";
import { formatBps } from "@/lib/constants/gst";
import { formatPaise } from "@/lib/format/money";
import { cn } from "@/lib/utils";
import { useCart, useCartHydrated, type CartLine, type CartShop } from "@/stores/cart-store";

import {
  availablePaymentModes,
  canPreview,
  lineIssuesFrom,
  toOrderBody,
  type LineIssue,
} from "../checkout";
import { useCreateOrderMutation, useOrderPreview } from "../hooks";
import {
  checkoutFormSchema,
  MAX_REFERENCE_LENGTH,
  PAYMENT_MODE_LABELS,
  type CheckoutFormValues,
  type OrderItem,
  type PaymentMode,
} from "../schemas";
import { BankPayPanel, CashPayNote, UpiPayPanel } from "./pay-panels";

const ERROR_COPY: Record<string, string> = {
  cannot_order_own_shop:
    "You work at this shop, so you can't order from it with this account. Ask a colleague to bill it at the counter.",
  payment_mode_unavailable:
    "The shop no longer accepts this payment mode. Choose another one and place the order again.",
  insufficient_stock: "Some items don't have enough stock. Fix the highlighted items.",
  product_unavailable: "Some items are no longer sold online. Remove the highlighted items.",
  idempotency_key_reused:
    "Your order changed after an earlier attempt. Check it and place it again.",
};

/**
 * /checkout (signed in): pickup or delivery, the shop's payment modes, and
 * the server's prices, tax and total from POST /orders/preview. The client
 * never computes the payable amount. Placing the order sends an
 * Idempotency-Key that is reused when the same order is retried.
 */
export function CheckoutView() {
  const hydrated = useCartHydrated();
  const shop = useCart((state) => state.shop);
  const lines = useCart((state) => state.lines);

  if (!hydrated) return <LoadingState label="Loading your cart…" rows={5} />;
  if (!shop || lines.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Your cart is empty"
        description="Add items from a shop near you, then come back to check out."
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
  return <CheckoutForShop cartShop={shop} lines={lines} />;
}

function CheckoutForShop({ cartShop, lines }: { cartShop: CartShop; lines: CartLine[] }) {
  const shop = useQuery(marketplaceQueries.shop(cartShop.id));
  const options = useQuery(marketplaceQueries.paymentOptions(cartShop.id));
  return (
    <QueryState
      query={shop}
      errorTitle="We couldn't load the shop"
      loading={<LoadingState label="Loading checkout…" rows={6} />}
    >
      {(shopData) => (
        <QueryState
          query={options}
          errorTitle="We couldn't load the shop's payment options"
          loading={<LoadingState label="Loading payment options…" rows={4} />}
        >
          {(optionsData) => <CheckoutForm shop={shopData} options={optionsData} lines={lines} />}
        </QueryState>
      )}
    </QueryState>
  );
}

function CheckoutForm({
  shop,
  options,
  lines,
}: {
  shop: MarketShopDetail;
  options: PaymentOptions;
  lines: CartLine[];
}) {
  const router = useRouter();
  const { notify } = useToast();
  const setQuantity = useCart((state) => state.setQuantity);
  const remove = useCart((state) => state.remove);
  const clear = useCart((state) => state.clear);
  const modes = availablePaymentModes(options);
  const create = useCreateOrderMutation();
  /** The Idempotency-Key of the current attempt and the body it was sent with. */
  const attempt = useRef<{ key: string; bodyJson: string } | null>(null);
  const [placeError, setPlaceError] = useState<{ message: string; requestId?: string } | null>(
    null,
  );
  const [placeIssues, setPlaceIssues] = useState<Record<string, LineIssue>>({});

  const form = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      fulfilment: "pickup",
      deliveryAddress: "",
      note: "",
      paymentMode: modes[0] ?? "cash",
      reference: "",
    },
  });
  const values = useWatch({ control: form.control }) as CheckoutFormValues;
  const { errors } = form.formState;

  const canOrder = shop.acceptsOrders && modes.length > 0;
  const previewBody = toOrderBody(shop.id, lines, values, { forPreview: true });
  const preview = useOrderPreview(previewBody, canOrder && canPreview(values));
  const previewIssues = lineIssuesFrom(preview.error);
  const issues = { ...placeIssues, ...previewIssues };
  const hasIssues = Object.keys(issues).length > 0;
  const total = preview.isCurrent && preview.data ? preview.data.totals.grandTotalPaise : null;
  const serverItems = new Map<string, OrderItem>(
    (preview.data?.items ?? []).map((item) => [item.productId, item]),
  );
  const previewMessage =
    preview.error && !hasIssues
      ? describeApiError(preview.error, ERROR_COPY).message
      : hasIssues
        ? "Some items need your attention before you can order."
        : null;

  async function place(checked: CheckoutFormValues) {
    setPlaceError(null);
    if (create.isPending) return;
    if (!preview.isCurrent || total === null || hasIssues) {
      setPlaceError({ message: "The total is still updating. Try again in a moment." });
      return;
    }
    const body = toOrderBody(shop.id, lines, checked, { forPreview: false });
    const bodyJson = JSON.stringify(body);
    // The same order as a failed attempt reuses its key, so it can't be placed twice.
    const key = attempt.current?.bodyJson === bodyJson ? attempt.current.key : createRequestId();
    attempt.current = { key, bodyJson };
    try {
      const order = await create.mutateAsync({ body, idempotencyKey: key });
      attempt.current = null;
      clear();
      notify(`Order ${order.orderNumber} placed.`);
      router.push(`${myOrderHref(order.id)}?placed=1` as Route);
    } catch (caught) {
      if (isApiError(caught)) {
        if (caught.code === "insufficient_stock" || caught.code === "product_unavailable") {
          setPlaceIssues(lineIssuesFrom(caught));
          attempt.current = null;
        }
        if (caught.code === "idempotency_key_reused") attempt.current = null;
      }
      const info = describeApiError(caught, ERROR_COPY);
      setPlaceError({
        message: info.message,
        ...(info.requestId ? { requestId: info.requestId } : {}),
      });
    }
  }

  function fixLine(productId: string, issue: LineIssue) {
    if (issue.kind === "stock" && issue.available !== null && issue.available > 0) {
      setQuantity(productId, issue.available);
    } else {
      remove(productId);
    }
    setPlaceIssues((current) => {
      const { [productId]: _fixed, ...rest } = current;
      return rest;
    });
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void form.handleSubmit(place)(event)}
      aria-label="Checkout"
      className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start"
    >
      <div className="min-w-0 space-y-5">
        {!shop.acceptsOrders ? (
          <FormAlert>
            {shop.name} isn&apos;t taking online orders right now. Your cart is saved; try again
            later.
          </FormAlert>
        ) : modes.length === 0 ? (
          <FormAlert>
            {shop.name} hasn&apos;t set up a way to pay online yet, so it can&apos;t take orders
            here. Visit the shop or try again later.
          </FormAlert>
        ) : null}

        <section aria-labelledby="checkout-items-title" className="card-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-4 sm:p-5">
            <h2 id="checkout-items-title" className="text-base font-semibold">
              Your order from{" "}
              <Link href={storefrontHref(shop)} className="text-primary-dark hover:underline">
                {shop.name}
              </Link>
            </h2>
            <Link
              href={cartHref}
              className="inline-flex min-h-10 items-center text-sm font-semibold text-primary-dark hover:underline"
            >
              Edit cart
            </Link>
          </div>
          <ul className="divide-y divide-slate-100" aria-label="Items">
            {lines.map((line) => (
              <CheckoutLine
                key={line.productId}
                line={line}
                serverItem={preview.isCurrent ? serverItems.get(line.productId) : undefined}
                issue={issues[line.productId]}
                onQuantity={(quantity) => {
                  setQuantity(line.productId, quantity);
                  setPlaceIssues({});
                }}
                onRemove={() => {
                  remove(line.productId);
                  setPlaceIssues({});
                }}
                onFix={(issue) => fixLine(line.productId, issue)}
              />
            ))}
          </ul>
        </section>

        <fieldset className="card-surface p-4 sm:p-5" disabled={!canOrder}>
          <legend className="sr-only">Pickup or delivery</legend>
          <h2 className="text-base font-semibold" aria-hidden="true">
            Pickup or delivery
          </h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <ChoiceCard
              register={form.register("fulfilment")}
              value="pickup"
              checked={values.fulfilment === "pickup"}
              icon={Store}
              title="Pick up at the shop"
              text={`${shop.address.line1 ? `${shop.address.line1}, ` : ""}${shop.address.city}`}
            />
            {shop.offersDelivery ? (
              <ChoiceCard
                register={form.register("fulfilment")}
                value="delivery"
                checked={values.fulfilment === "delivery"}
                icon={Truck}
                title="Home delivery"
                text="The shop delivers to your address."
              />
            ) : null}
          </div>
          {!shop.offersDelivery ? (
            <p className="mt-2 text-sm text-muted-foreground">{shop.name} offers pickup only.</p>
          ) : null}
          {values.fulfilment === "delivery" ? (
            <TextareaField
              id="checkout-address"
              label="Delivery address"
              labelSuffix="*"
              rows={3}
              className="mt-4"
              autoComplete="street-address"
              placeholder="House, street, area, landmark"
              error={errors.deliveryAddress?.message}
              {...form.register("deliveryAddress")}
            />
          ) : null}
          <TextareaField
            id="checkout-note"
            label="Note for the shop"
            labelSuffix="(optional)"
            rows={2}
            className="mt-4"
            placeholder="e.g. Please pack separately"
            error={errors.note?.message}
            {...form.register("note")}
          />
        </fieldset>

        {modes.length > 0 ? (
          <fieldset className="card-surface p-4 sm:p-5" disabled={!canOrder}>
            <legend className="sr-only">How will you pay?</legend>
            <h2 className="text-base font-semibold" aria-hidden="true">
              How will you pay?
            </h2>
            <p className="text-sm text-muted-foreground">
              You pay {shop.name} directly. The shop confirms UPI and bank payments.
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {modes.map((mode) => (
                <ChoiceCard
                  key={mode}
                  register={form.register("paymentMode")}
                  value={mode}
                  checked={values.paymentMode === mode}
                  icon={MODE_ICONS[mode]}
                  title={PAYMENT_MODE_LABELS[mode]}
                  text={MODE_HINTS[mode](values.fulfilment)}
                />
              ))}
            </div>
            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
              {values.paymentMode === "upi" ? (
                <UpiPayPanel
                  upiId={options.upiId}
                  upiName={options.upiName}
                  qrImageUrl={options.qrImageUrl}
                  shopName={shop.name}
                  amountPaise={total}
                />
              ) : values.paymentMode === "bank_transfer" && options.bank ? (
                <BankPayPanel bank={options.bank} amountPaise={total} />
              ) : (
                <CashPayNote fulfilment={values.fulfilment} />
              )}
              {values.paymentMode !== "cash" ? (
                <TextField
                  id="checkout-reference"
                  className="mt-4"
                  label={
                    values.paymentMode === "upi"
                      ? "UPI transaction ID / UTR"
                      : "Bank transfer reference (UTR)"
                  }
                  labelSuffix="(optional)"
                  autoComplete="off"
                  maxLength={MAX_REFERENCE_LENGTH}
                  hint="Paid already? Enter it now. You can also add it later from your order."
                  error={errors.reference?.message}
                  {...form.register("reference")}
                />
              ) : null}
            </div>
          </fieldset>
        ) : null}
      </div>

      <aside aria-label="Order total" className="space-y-3 lg:sticky lg:top-28">
        <section className="card-surface p-4 sm:p-5">
          <h2 className="text-base font-semibold">Total</h2>
          <TotalsBlock
            totals={preview.data?.totals ?? null}
            stale={!preview.isCurrent}
            updating={preview.isUpdating}
            waitingForAddress={canOrder && !canPreview(values)}
          />
          {previewMessage ? <FormAlert className="mt-3">{previewMessage}</FormAlert> : null}
          {placeError ? (
            <FormAlert className="mt-3">
              {placeError.message}
              {placeError.requestId ? (
                <span className="mt-1 block text-xs">Reference: {placeError.requestId}</span>
              ) : null}
            </FormAlert>
          ) : null}
          <Button
            type="submit"
            size="xl"
            className="mt-4 w-full"
            disabled={!canOrder || total === null || hasIssues || create.isPending}
            aria-busy={create.isPending || undefined}
          >
            {create.isPending ? (
              <>
                <Loader2 aria-hidden="true" className="animate-spin" />
                Placing order…
              </>
            ) : total !== null ? (
              `Place order · ${formatPaise(total)}`
            ) : (
              "Place order"
            )}
          </Button>
          <p className="mt-2 text-xs text-muted-foreground">
            The shop reserves your items when you order and confirms it soon. Orders not accepted
            within 24 hours are cancelled automatically.
          </p>
        </section>
      </aside>
    </form>
  );
}

const MODE_ICONS: Record<PaymentMode, LucideIcon> = {
  upi: Smartphone,
  bank_transfer: Building2,
  cash: Banknote,
};

const MODE_HINTS: Record<PaymentMode, (fulfilment: string) => string> = {
  upi: () => "Scan the shop's QR or pay its UPI ID",
  bank_transfer: () => "Transfer to the shop's bank account",
  cash: (fulfilment) =>
    fulfilment === "delivery" ? "Cash on delivery" : "Pay at the shop on pickup",
};

function ChoiceCard({
  register,
  value,
  checked,
  icon: Icon,
  title,
  text,
}: {
  register: UseFormRegisterReturn;
  value: string;
  checked: boolean;
  icon: LucideIcon;
  title: string;
  text: string;
}) {
  return (
    <label
      className={cn(
        "flex min-h-16 cursor-pointer items-start gap-3 rounded-2xl border p-3 transition has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-primary/20",
        checked
          ? "border-primary bg-accent shadow-sm"
          : "border-slate-200 bg-white hover:border-slate-300",
      )}
    >
      <input type="radio" value={value} className="mt-1 size-4 accent-primary" {...register} />
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary-dark" />
      <span className="min-w-0">
        <span className="block font-semibold text-foreground">{title}</span>
        <span className="block text-sm text-muted-foreground">{text}</span>
      </span>
    </label>
  );
}

function CheckoutLine({
  line,
  serverItem,
  issue,
  onQuantity,
  onRemove,
  onFix,
}: {
  line: CartLine;
  serverItem: OrderItem | undefined;
  issue: LineIssue | undefined;
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
  onFix: (issue: LineIssue) => void;
}) {
  const issueText =
    issue?.kind === "unavailable"
      ? "No longer available online."
      : issue?.kind === "stock"
        ? issue.available === null || issue.available === 0
          ? "Out of stock right now."
          : `Only ${issue.available} available.`
        : null;
  const fixLabel =
    issue?.kind === "stock" && issue.available !== null && issue.available > 0
      ? `Change to ${issue.available}`
      : "Remove item";
  return (
    <li className={cn("flex flex-col gap-3 p-4 sm:p-5", issue && "bg-red-50/60")}>
      <div className="flex items-start gap-3">
        <Avatar name={line.name} shape="square" size="md" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold break-words">{line.name}</p>
          <p className="text-sm text-muted-foreground">
            {sizeLabel(line)} ·{" "}
            {serverItem
              ? `${formatPaise(serverItem.unitPricePaise)} each${serverItem.taxRateBps ? `, GST ${formatBps(serverItem.taxRateBps)}` : ""}`
              : `${formatPaise(line.unitPricePaise)} each (estimate)`}
          </p>
        </div>
        <p className="shrink-0 font-semibold tabular-nums">
          {serverItem ? (
            formatPaise(serverItem.totalPaise)
          ) : (
            <span className="text-muted-foreground">…</span>
          )}
        </p>
      </div>
      {issueText ? (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-2 text-sm font-semibold text-red-700"
        >
          <CircleAlert aria-hidden="true" className="size-4" />
          {issueText}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-10"
            onClick={() => issue && onFix(issue)}
            aria-label={`${fixLabel} for ${line.name}`}
          >
            {fixLabel}
          </Button>
        </div>
      ) : null}
      <div className="flex items-center justify-between gap-3">
        <QuantityStepper
          label={`Quantity of ${line.name}`}
          value={line.quantity}
          onChange={onQuantity}
        />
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

function TotalsBlock({
  totals,
  stale,
  updating,
  waitingForAddress,
}: {
  totals: { subtotalPaise: number; taxPaise: number; grandTotalPaise: number } | null;
  /** The totals are from an earlier version of the order (it changed since). */
  stale: boolean;
  updating: boolean;
  waitingForAddress: boolean;
}) {
  if (waitingForAddress) {
    return (
      <p className="mt-3 text-sm text-muted-foreground">
        Enter the delivery address to see the total.
      </p>
    );
  }
  if (!totals) {
    return (
      <p role="status" className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
        {updating ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : null}
        {updating ? "Getting the shop's prices…" : "The total appears here."}
      </p>
    );
  }
  return (
    <div className="mt-3">
      <dl
        className={cn("space-y-2 text-sm transition-opacity", stale && "opacity-60")}
        aria-busy={updating || undefined}
      >
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Items</dt>
          <dd className="tabular-nums">{formatPaise(totals.subtotalPaise)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Tax</dt>
          <dd className="tabular-nums">{formatPaise(totals.taxPaise)}</dd>
        </div>
        <div className="flex justify-between gap-3 border-t border-dashed border-slate-200 pt-2 text-base font-bold">
          <dt>To pay</dt>
          <dd className="tabular-nums">{formatPaise(totals.grandTotalPaise)}</dd>
        </div>
      </dl>
      {updating ? (
        <p role="status" className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
          Updating the total…
        </p>
      ) : null}
    </div>
  );
}
