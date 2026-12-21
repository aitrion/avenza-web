"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { useToast } from "@/components/feedback/toast";
import { FormAlert } from "@/components/forms/form-alert";
import { SelectField } from "@/components/forms/select-field";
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
import { productKeys } from "@/features/catalog/queries";
import type { Product } from "@/features/catalog/schemas";
import { describeApiError, isApiError } from "@/lib/api";
import { cn } from "@/lib/utils";

import { useAdjustStockMutation } from "../hooks";
import {
  ADJUST_REASON_LABELS,
  ADJUST_REASONS,
  adjustDirection,
  adjustFormSchema,
  adjustmentChange,
  EMPTY_ADJUST_FORM,
  insufficientStockDetailsSchema,
  toAdjustBody,
  type AdjustFormInput,
  type AdjustFormOutput,
} from "../schemas";
import { StockChangePreview } from "./stock-change-preview";

interface AdjustStockDialogProps {
  shopId: string;
  product: Product;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const REASON_OPTIONS = ADJUST_REASONS.map((reason) => ({
  value: reason,
  label: ADJUST_REASON_LABELS[reason],
}));

/**
 * Damage, expiry, a stock count or another correction (POST …/adjust,
 * inventory.adjust). A count sends the counted quantity and the server works out
 * the change; the others send a signed delta. The dialog stops a change below
 * zero, and the server's `insufficient_stock` (with `details.available`) is
 * shown if the stock moved meanwhile.
 */
export function AdjustStockDialog({ shopId, product, open, onOpenChange }: AdjustStockDialogProps) {
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const adjust = useAdjustStockMutation(shopId, product.id);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<AdjustFormInput, unknown, AdjustFormOutput>({
    resolver: zodResolver(adjustFormSchema),
    defaultValues: EMPTY_ADJUST_FORM,
  });
  const { errors } = form.formState;
  const values = useWatch({ control: form.control }) as AdjustFormInput;
  const reason = values.reason;
  const available = product.stock.available;
  const change = adjustmentChange(values, available);
  const direction = adjustDirection(values);

  function close(next: boolean) {
    if (!next) {
      form.reset(EMPTY_ADJUST_FORM);
      setFormError(null);
      adjust.reset();
    }
    onOpenChange(next);
  }

  const onSubmit = form.handleSubmit(async (parsed) => {
    setFormError(null);
    const delta = adjustmentChange(parsed, available) ?? 0;
    if (parsed.reason === "count" && delta === 0) {
      form.setError("countedQuantity", {
        type: "manual",
        message: `That's the stock already recorded (${available}). Nothing to change.`,
      });
      return;
    }
    if (available + delta < 0) {
      form.setError("quantity", {
        type: "manual",
        message: `Only ${available} ${product.unit} in stock. You can't remove more than that.`,
      });
      return;
    }
    try {
      const saved = await adjust.mutateAsync(toAdjustBody(parsed));
      notify(
        `Stock adjusted: ${saved.name} now has ${saved.stock.available.toLocaleString("en-IN")} ${saved.unit}.`,
      );
      close(false);
    } catch (caught) {
      if (isApiError(caught) && caught.code === "insufficient_stock") {
        const details = insufficientStockDetailsSchema.safeParse(caught.details);
        setFormError(
          details.success
            ? `Only ${details.data.available} ${product.unit} are in stock now (the stock changed since you opened this). Check the quantity and try again.`
            : describeApiError(caught).message,
        );
        void queryClient.invalidateQueries({ queryKey: productKeys.all(shopId) });
      } else {
        setFormError(describeApiError(caught).message);
      }
    }
  });

  const id = `adjust-${product.id}`;

  return (
    <Dialog open={open} onOpenChange={(next) => (adjust.isPending ? undefined : close(next))}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Adjust stock</DialogTitle>
          <DialogDescription>
            {product.name}
            {product.packSize ? ` · ${product.packSize}` : ""}. Every adjustment is kept in the
            stock history.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={onSubmit}
          aria-label={`Adjust stock of ${product.name}`}
          className="flex flex-col gap-5"
        >
          <SelectField
            id={`${id}-reason`}
            label="Reason"
            options={REASON_OPTIONS}
            error={errors.reason?.message}
            {...form.register("reason")}
          />

          {reason === "count" ? (
            <TextField
              id={`${id}-counted`}
              label={`Counted quantity (${product.unit})`}
              labelSuffix="*"
              inputMode="numeric"
              autoComplete="off"
              hint={`How many are on the shelf now. AVENZA has ${available} on record.`}
              error={errors.countedQuantity?.message}
              {...form.register("countedQuantity")}
            />
          ) : (
            <>
              {reason === "other" ? (
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-2 text-sm font-semibold text-foreground">Change</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {(["remove", "add"] as const).map((option) => (
                      <label
                        key={option}
                        className={cn(
                          "flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3 text-sm font-semibold transition has-focus-visible:ring-4 has-focus-visible:ring-primary/15",
                          values.direction === option
                            ? "border-primary bg-accent text-primary-dark"
                            : "border-slate-200 bg-card text-foreground hover:bg-surface-2",
                        )}
                      >
                        <input
                          type="radio"
                          value={option}
                          className="size-4 accent-primary"
                          {...form.register("direction")}
                        />
                        {option === "remove" ? "Remove stock (−)" : "Add stock (+)"}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : null}
              <TextField
                id={`${id}-quantity`}
                label={
                  direction === "remove"
                    ? `Quantity to remove (${product.unit})`
                    : `Quantity to add (${product.unit})`
                }
                labelSuffix="*"
                inputMode="numeric"
                autoComplete="off"
                error={errors.quantity?.message}
                {...form.register("quantity")}
              />
            </>
          )}

          <TextareaField
            id={`${id}-note`}
            label="Note"
            labelSuffix={reason === "other" ? "*" : "(optional)"}
            rows={2}
            placeholder={reason === "count" ? "e.g. Monthly shelf count" : "What happened?"}
            error={errors.note?.message}
            {...form.register("note")}
          />

          <StockChangePreview
            available={available}
            change={change}
            unit={product.unit}
            threshold={product.stock.lowStockThreshold}
          />
          {formError ? <FormAlert>{formError}</FormAlert> : null}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => close(false)}
              disabled={adjust.isPending}
            >
              Cancel
            </Button>
            <SubmitButton pending={adjust.isPending} pendingLabel="Saving…" className="sm:w-auto">
              <SlidersHorizontal aria-hidden="true" />
              Save adjustment
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
