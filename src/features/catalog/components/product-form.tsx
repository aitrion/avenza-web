"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  Barcode,
  Boxes,
  IndianRupee,
  Lock,
  Package,
  RefreshCw,
  Save,
  Store,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useState, type KeyboardEvent, type ReactNode } from "react";
import { Controller, useForm, useWatch, type Path } from "react-hook-form";

import { CardTitle, DashCard } from "@/components/dashboard";
import { DetailItem, DetailList } from "@/components/data/detail-list";
import { FormAlert } from "@/components/forms/form-alert";
import { MoneyField } from "@/components/forms/money-field";
import { MonthYearInput, formatMonthYear } from "@/components/forms/month-year-input";
import { SelectField } from "@/components/forms/select-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { SwitchField } from "@/components/forms/switch-field";
import { TextField } from "@/components/forms/text-field";
import { TextareaField } from "@/components/forms/textarea-field";
import { Button } from "@/components/ui/button";
import { describeApiError, getFieldErrors, isApiError } from "@/lib/api";
import { formatBps, GST_RATE_PERCENTS } from "@/lib/constants/gst";
import { formatPaise, rupeesToPaise } from "@/lib/format/money";

import type { CatalogAccess } from "../access";
import { useCreateProductMutation, useUpdateProductMutation } from "../hooks";
import {
  emptyProductForm,
  isEmptyUpdate,
  PRODUCT_UNIT_LABELS,
  PRODUCT_UNITS,
  productFormSchema,
  productToForm,
  toCreateProductBody,
  toUpdateProductBody,
  type Product,
  type ProductFormInput,
  type ProductFormOutput,
} from "../schemas";
import { CategoryPicker } from "./category-picker";

/** API field names → form fields, for `validation_failed` details. */
const SERVER_FIELDS: Record<string, Path<ProductFormInput>> = {
  name: "name",
  brand: "brand",
  categoryId: "categoryId",
  sku: "sku",
  barcode: "barcode",
  unit: "unit",
  packSize: "packSize",
  sellingPricePaise: "sellingPrice",
  mrpPaise: "mrp",
  purchasePricePaise: "purchasePrice",
  taxRateBps: "taxRate",
  hsnCode: "hsnCode",
  batchNo: "batchNo",
  expiryDate: "expiryDate",
  description: "description",
  openingStock: "openingStock",
  lowStockThreshold: "lowStockThreshold",
};

const UNIT_OPTIONS = PRODUCT_UNITS.map((unit) => ({
  value: unit,
  label: PRODUCT_UNIT_LABELS[unit],
}));

interface ProductFormProps {
  shopId: string;
  access: CatalogAccess;
  /** Where Cancel goes. */
  cancelHref: Route;
  /** Called with the saved product (navigate, toast). */
  onSaved: (product: Product, mode: "create" | "edit") => void;
}

type CreateProps = ProductFormProps & {
  mode: "create";
  /** The shop's default GST rate for new products. */
  defaultTaxRateBps?: number;
};

type EditProps = ProductFormProps & {
  mode: "edit";
  product: Product;
  /** Refetches the product after a 409; the parent remounts the form with it. */
  onReload: () => Promise<unknown>;
};

/**
 * Add or edit a product (RHF + Zod). Money is typed in rupees and sent as paise;
 * GST is a slab sent as basis points. Edit sends only changed fields plus
 * `version`; a stale version (409 `conflict`) offers a reload. Price and tax
 * fields are read-only on edit without catalog.price.update, and the purchase
 * price is hidden without catalog.cost.view (usability only; the API decides).
 */
export function ProductForm(props: CreateProps | EditProps) {
  const { shopId, access, cancelHref, onSaved, mode } = props;
  const product = props.mode === "edit" ? props.product : null;
  const priceLocked = mode === "edit" && !access.canEditPrice;

  const create = useCreateProductMutation(shopId);
  const update = useUpdateProductMutation(shopId, product?.id ?? "");
  const pending = create.isPending || update.isPending;
  const [formError, setFormError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [reloading, setReloading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const form = useForm<ProductFormInput, unknown, ProductFormOutput>({
    resolver: zodResolver(productFormSchema(mode)),
    defaultValues: product
      ? productToForm(product)
      : emptyProductForm(props.mode === "create" ? props.defaultTaxRateBps : 0),
  });
  const { errors, isDirty } = form.formState;
  const [sellingPrice, mrp, purchasePrice, taxRate] = useWatch({
    control: form.control,
    name: ["sellingPrice", "mrp", "purchasePrice", "taxRate"],
  });

  const sellingPaise = rupeesToPaise(sellingPrice);
  const mrpPaise = rupeesToPaise(mrp);
  const purchasePaise = rupeesToPaise(purchasePrice);
  const mrpWarning = sellingPaise !== null && mrpPaise !== null && mrpPaise < sellingPaise;
  const costWarning =
    access.canViewCost &&
    sellingPaise !== null &&
    purchasePaise !== null &&
    purchasePaise > sellingPaise;

  const rateOptions = GST_RATE_PERCENTS.map((rate) => ({ value: String(rate), label: `${rate}%` }));
  if (!rateOptions.some((option) => option.value === taxRate)) {
    rateOptions.push({ value: taxRate, label: `${taxRate}% (current)` });
  }

  function applyServerErrors(caught: unknown): boolean {
    const fieldErrors = getFieldErrors(caught);
    let applied = false;
    for (const [field, message] of Object.entries(fieldErrors)) {
      const target = SERVER_FIELDS[field];
      if (!target) continue;
      form.setError(target, { type: "server", message }, { shouldFocus: !applied });
      applied = true;
    }
    return applied;
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    setNotice(null);
    setConflict(false);
    try {
      if (props.mode === "create") {
        const saved = await create.mutateAsync(toCreateProductBody(values, access));
        onSaved(saved, "create");
        return;
      }
      const body = toUpdateProductBody(values, props.product, access);
      if (isEmptyUpdate(body)) {
        setNotice("Nothing has changed, so there's nothing to save.");
        return;
      }
      const saved = await update.mutateAsync(body);
      onSaved(saved, "edit");
    } catch (caught) {
      const info = describeApiError(caught);
      if (isApiError(caught) && caught.code === "conflict" && mode === "edit") {
        setConflict(true);
      } else if (info.code === "sku_taken") {
        form.setError("sku", { type: "server", message: info.message }, { shouldFocus: true });
      } else if (info.code === "barcode_taken") {
        form.setError("barcode", { type: "server", message: info.message }, { shouldFocus: true });
      } else if (!applyServerErrors(caught)) {
        setFormError(info.message);
      }
    }
  });

  async function reload() {
    if (props.mode !== "edit") return;
    setReloading(true);
    try {
      await props.onReload();
    } finally {
      setReloading(false);
    }
  }

  /** A barcode scanner types the code and presses Enter: keep that from submitting the form. */
  function onBarcodeKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") event.preventDefault();
  }

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      aria-label={mode === "create" ? "Add product" : `Edit ${product?.name ?? "product"}`}
      className="space-y-4 sm:space-y-6"
    >
      {conflict ? (
        <FormAlert
          title="This product was changed by someone else"
          action={
            <Button
              type="button"
              variant="outline"
              onClick={() => void reload()}
              disabled={reloading}
            >
              <RefreshCw aria-hidden="true" />
              {reloading ? "Reloading…" : "Reload the latest version"}
            </Button>
          }
        >
          Reload to see their changes, then make yours again. Your unsaved edits will be replaced.
        </FormAlert>
      ) : null}

      <Section
        id="product-basics"
        icon={Package}
        title="Product"
        hint="What customers and staff see"
      >
        <TextField
          id="product-name"
          label="Product name"
          labelSuffix="*"
          autoComplete="off"
          placeholder="e.g. Parle-G Biscuits"
          error={errors.name?.message}
          {...form.register("name")}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            id="product-brand"
            label="Brand"
            labelSuffix="(optional)"
            autoComplete="off"
            error={errors.brand?.message}
            {...form.register("brand")}
          />
          <Controller
            control={form.control}
            name="categoryId"
            render={({ field }) => (
              <CategoryPicker
                shopId={shopId}
                id="product-category"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                error={errors.categoryId?.message}
                canCreate={access.canManageCatalog}
                current={
                  product?.categoryId
                    ? { id: product.categoryId, name: product.categoryName ?? "Current category" }
                    : null
                }
              />
            )}
          />
        </div>
        <TextareaField
          id="product-description"
          label="Description"
          labelSuffix="(optional)"
          hint="Ingredients, composition, size or anything that helps a customer choose."
          error={errors.description?.message}
          {...form.register("description")}
        />
      </Section>

      <Section
        id="product-codes"
        icon={Barcode}
        title="Codes"
        hint="For search, scanning and GST invoices"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            id="product-sku"
            label="SKU"
            labelSuffix={mode === "create" ? "(optional)" : "*"}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            hint={mode === "create" ? "Leave blank and AVENZA creates one." : undefined}
            inputClassName="font-mono"
            error={errors.sku?.message}
            {...form.register("sku")}
          />
          <TextField
            id="product-barcode"
            label="Barcode"
            labelSuffix="(optional)"
            autoComplete="off"
            spellCheck={false}
            inputMode="text"
            hint="Click here and scan the pack, or type the number."
            inputClassName="font-mono"
            onKeyDown={onBarcodeKeyDown}
            error={errors.barcode?.message}
            {...form.register("barcode")}
          />
        </div>
        <TextField
          id="product-hsn"
          label="HSN code"
          labelSuffix="(optional)"
          inputMode="numeric"
          autoComplete="off"
          maxLength={8}
          hint="Printed on GST invoices. 4 to 8 digits."
          className="sm:max-w-xs"
          inputClassName="font-mono"
          error={errors.hsnCode?.message}
          {...form.register("hsnCode")}
        />
      </Section>

      <Section
        id="product-price"
        icon={IndianRupee}
        title="Price and GST"
        hint={priceLocked ? "Read only for you" : "In rupees. Bills use the selling price."}
      >
        {priceLocked && product ? (
          <>
            <DetailList columns={3}>
              <DetailItem label="Selling price">
                {formatPaise(product.sellingPricePaise)}
              </DetailItem>
              <DetailItem label="MRP">
                {product.mrpPaise === null ? null : formatPaise(product.mrpPaise)}
              </DetailItem>
              {access.canViewCost ? (
                <DetailItem label="Purchase price">
                  {product.purchasePricePaise === null
                    ? null
                    : formatPaise(product.purchasePricePaise)}
                </DetailItem>
              ) : null}
              <DetailItem label="GST rate">{formatBps(product.taxRateBps)}</DetailItem>
            </DetailList>
            <p className="flex items-center gap-2 rounded-xl bg-surface-2 px-3 py-2.5 text-sm text-muted-foreground">
              <Lock aria-hidden="true" className="size-4 shrink-0" />
              Only someone allowed to change prices can edit these.
            </p>
          </>
        ) : (
          <>
            <div className="grid gap-5 sm:grid-cols-3">
              <MoneyField
                id="product-selling-price"
                label="Selling price"
                labelSuffix="*"
                placeholder="0.00"
                error={errors.sellingPrice?.message}
                {...form.register("sellingPrice")}
              />
              <MoneyField
                id="product-mrp"
                label="MRP"
                labelSuffix="(optional)"
                placeholder="0.00"
                error={errors.mrp?.message}
                {...form.register("mrp")}
              />
              {access.canViewCost ? (
                <MoneyField
                  id="product-purchase-price"
                  label="Purchase price"
                  labelSuffix="(optional)"
                  placeholder="0.00"
                  hint="What you pay. Only people who can see costs see this."
                  error={errors.purchasePrice?.message}
                  {...form.register("purchasePrice")}
                />
              ) : null}
            </div>
            {mrpWarning ? (
              <Warning>
                The selling price is higher than the MRP. Shops can&apos;t charge above MRP, so
                check both amounts.
              </Warning>
            ) : null}
            {costWarning ? (
              <Warning>
                The purchase price is higher than the selling price: you&apos;d sell at a loss.
              </Warning>
            ) : null}
            <SelectField
              id="product-gst"
              label="GST rate"
              options={rateOptions}
              hint="Bills work out GST from this rate."
              className="sm:max-w-xs"
              error={errors.taxRate?.message}
              {...form.register("taxRate")}
            />
          </>
        )}
      </Section>

      <Section
        id="product-stock"
        icon={Boxes}
        title="Unit and stock"
        hint="How you count this product"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField
            id="product-unit"
            label="Unit"
            options={UNIT_OPTIONS}
            hint="Stock and bills count in this unit."
            error={errors.unit?.message}
            {...form.register("unit")}
          />
          <TextField
            id="product-pack-size"
            label="Pack size"
            labelSuffix="(optional)"
            autoComplete="off"
            placeholder="e.g. 10 tablets, 500 g, 1 l"
            error={errors.packSize?.message}
            {...form.register("packSize")}
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {mode === "create" ? (
            <TextField
              id="product-opening-stock"
              label="Opening stock"
              labelSuffix="(optional)"
              inputMode="numeric"
              autoComplete="off"
              placeholder="0"
              hint="Units on your shelf right now."
              error={errors.openingStock?.message}
              {...form.register("openingStock")}
            />
          ) : null}
          <TextField
            id="product-low-stock"
            label="Low-stock alert at"
            labelSuffix="(optional)"
            inputMode="numeric"
            autoComplete="off"
            hint="Warn me when stock falls to this many units or fewer."
            error={errors.lowStockThreshold?.message}
            {...form.register("lowStockThreshold")}
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            id="product-batch"
            label="Batch no."
            labelSuffix="(optional)"
            autoComplete="off"
            spellCheck={false}
            error={errors.batchNo?.message}
            {...form.register("batchNo")}
          />
          <Controller
            control={form.control}
            name="expiryDate"
            render={({ field }) => (
              <MonthYearInput
                id="product-expiry"
                label="Expiry"
                labelSuffix="(optional, MM/YYYY)"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                years={{ from: -2, to: 10 }}
                error={errors.expiryDate?.message}
                hint={
                  product?.expiryDate
                    ? `Currently ${formatMonthYear(product.expiryDate)}`
                    : undefined
                }
              />
            )}
          />
        </div>
      </Section>

      <Section id="product-marketplace" icon={Store} title="Marketplace" hint="Online shoppers">
        <Controller
          control={form.control}
          name="marketplaceVisible"
          render={({ field }) => (
            <SwitchField
              id="product-marketplace-visible"
              label="Show on the AVENZA marketplace"
              description="When your shop is on the marketplace, customers can find and order this product. Exact stock is never shown."
              checked={field.value}
              onCheckedChange={field.onChange}
            />
          )}
        />
      </Section>

      {notice ? <FormAlert tone="info">{notice}</FormAlert> : null}
      {formError ? <FormAlert>{formError}</FormAlert> : null}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button asChild variant="outline" size="lg">
          <Link href={cancelHref}>Cancel</Link>
        </Button>
        <SubmitButton
          pending={pending}
          pendingLabel="Saving…"
          disabled={mode === "edit" && !isDirty}
          className="sm:w-auto"
        >
          <Save aria-hidden="true" />
          {mode === "create" ? "Add product" : "Save changes"}
        </SubmitButton>
      </div>
    </form>
  );
}

function Section({
  id,
  icon: Icon,
  title,
  hint,
  children,
}: {
  id: string;
  icon: typeof Package;
  title: string;
  hint: string;
  children: ReactNode;
}) {
  return (
    <DashCard aria-labelledby={`${id}-title`}>
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-primary-dark">
          <Icon aria-hidden="true" className="size-5" />
        </span>
        <CardTitle id={`${id}-title`} title={title} hint={hint} />
      </div>
      <div className="mt-5 flex flex-col gap-5">{children}</div>
    </DashCard>
  );
}

function Warning({ children }: { children: ReactNode }) {
  return (
    <p
      role="status"
      className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900"
    >
      <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning-strong" />
      <span>
        <span className="font-semibold">Check this: </span>
        {children}
      </span>
    </p>
  );
}
