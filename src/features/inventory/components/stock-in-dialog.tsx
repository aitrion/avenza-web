"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { PackagePlus } from "lucide-react";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";

import { useToast } from "@/components/feedback/toast";
import { FormAlert } from "@/components/forms/form-alert";
import { MoneyField } from "@/components/forms/money-field";
import { MonthYearInput } from "@/components/forms/month-year-input";
import { SubmitButton } from "@/components/forms/submit-button";
import { TextField } from "@/components/forms/text-field";
import { TextareaField } from "@/components/forms/textarea-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Product } from "@/features/catalog/schemas";
import { applyServerFieldErrors } from "@/features/auth/form-errors";
import { describeApiError } from "@/lib/api";

import { useStockInMutation } from "../hooks";
import {
  EMPTY_STOCK_IN_FORM,
  stockInFormSchema,
  toStockInBody,
  type StockInFormInput,
  type StockInFormOutput,
} from "../schemas";
import { StockChangePreview } from "./stock-change-preview";

interface StockInDialogProps {
  shopId: string;
  product: Product;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** catalog.cost.view: ask for the purchase price. */
  canViewCost: boolean;
}

/** Record received stock (POST …/stock-in, inventory.stock_in). */
export function StockInDialog({
  shopId,
  product,
  open,
  onOpenChange,
  canViewCost,
}: StockInDialogProps) {
  const { notify } = useToast();
  const stockIn = useStockInMutation(shopId, product.id);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<StockInFormInput, unknown, StockInFormOutput>({
    resolver: zodResolver(stockInFormSchema),
    defaultValues: EMPTY_STOCK_IN_FORM,
  });
  const { errors } = form.formState;
  const quantity = useWatch({ control: form.control, name: "quantity" });
  const added = /^\d{1,9}$/.test(quantity.trim()) ? Number(quantity.trim()) : null;

  function close(next: boolean) {
    if (!next) {
      form.reset(EMPTY_STOCK_IN_FORM);
      setFormError(null);
      stockIn.reset();
    }
    onOpenChange(next);
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const saved = await stockIn.mutateAsync(toStockInBody(values, { canViewCost }));
      notify(
        `Stock in: ${saved.name} now has ${saved.stock.available.toLocaleString("en-IN")} ${saved.unit}.`,
      );
      close(false);
    } catch (caught) {
      if (
        !applyServerFieldErrors(form.setError, caught, [
          "quantity",
          "batchNo",
          "expiryDate",
          "note",
        ])
      ) {
        setFormError(describeApiError(caught).message);
      }
    }
  });

  const id = `stock-in-${product.id}`;

  return (
    <Dialog open={open} onOpenChange={(next) => (stockIn.isPending ? undefined : close(next))}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Stock in</DialogTitle>
          <DialogDescription>
            {product.name}
            {product.packSize ? ` · ${product.packSize}` : ""}. Record a delivery you received.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={onSubmit}
          aria-label={`Stock in ${product.name}`}
          className="flex flex-col gap-5"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              id={`${id}-quantity`}
              label={`Quantity (${product.unit})`}
              labelSuffix="*"
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              error={errors.quantity?.message}
              {...form.register("quantity")}
            />
            {canViewCost ? (
              <MoneyField
                id={`${id}-price`}
                label="Purchase price per unit"
                labelSuffix="(optional)"
                placeholder="0.00"
                error={errors.purchasePrice?.message}
                {...form.register("purchasePrice")}
              />
            ) : null}
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              id={`${id}-batch`}
              label="Batch no."
              labelSuffix="(optional)"
              autoComplete="off"
              error={errors.batchNo?.message}
              {...form.register("batchNo")}
            />
            <Controller
              control={form.control}
              name="expiryDate"
              render={({ field }) => (
                <MonthYearInput
                  id={`${id}-expiry`}
                  label="Expiry"
                  labelSuffix="(optional)"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  years={{ from: 0, to: 10 }}
                  error={errors.expiryDate?.message}
                />
              )}
            />
          </div>
          <TextareaField
            id={`${id}-note`}
            label="Note"
            labelSuffix="(optional)"
            placeholder="Supplier, invoice number…"
            rows={2}
            error={errors.note?.message}
            {...form.register("note")}
          />
          <StockChangePreview
            available={product.stock.available}
            change={added}
            unit={product.unit}
            threshold={product.stock.lowStockThreshold}
          />
          {formError ? <FormAlert>{formError}</FormAlert> : null}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => close(false)}
              disabled={stockIn.isPending}
            >
              Cancel
            </Button>
            <SubmitButton pending={stockIn.isPending} pendingLabel="Saving…" className="sm:w-auto">
              <PackagePlus aria-hidden="true" />
              Add stock
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
