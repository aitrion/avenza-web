"use client";

import { useQuery } from "@tanstack/react-query";
import { Check, Plus, X } from "lucide-react";
import { useState, type KeyboardEvent } from "react";

import { SelectField } from "@/components/forms/select-field";
import { inputClass } from "@/components/forms/text-field";
import { Button } from "@/components/ui/button";
import { describeApiError } from "@/lib/api";
import { cn } from "@/lib/utils";

import { useCreateCategoryMutation } from "../hooks";
import { catalogQueries } from "../queries";
import { categoryNameSchema, sortCategories } from "../schemas";

interface CategoryPickerProps {
  shopId: string;
  id: string;
  value: string;
  onChange: (categoryId: string) => void;
  onBlur?: () => void;
  error?: string;
  /** Show "Add category" (catalog.manage). */
  canCreate: boolean;
  disabled?: boolean;
  /** The product's current category, kept in the list even if it was archived since. */
  current?: { id: string; name: string } | null;
}

/**
 * The shop's active categories as a native select, with an inline "Add
 * category" row (jai-mata-di CategoryPicker's "Other category" box). Enter in
 * the new-name box adds the category; it never submits the product form.
 */
export function CategoryPicker({
  shopId,
  id,
  value,
  onChange,
  onBlur,
  error,
  canCreate,
  disabled = false,
  current,
}: CategoryPickerProps) {
  const categories = useQuery(catalogQueries.categories(shopId));
  const create = useCreateCategoryMutation(shopId);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [addError, setAddError] = useState<string | null>(null);

  const options = sortCategories(categories.data ?? []).map((category) => ({
    value: category.id,
    label: category.name,
  }));
  if (current && !options.some((option) => option.value === current.id)) {
    options.push({ value: current.id, label: `${current.name} (archived)` });
  }

  function cancel() {
    setAdding(false);
    setName("");
    setAddError(null);
    create.reset();
  }

  function add() {
    const parsed = categoryNameSchema.safeParse(name);
    if (!parsed.success) {
      setAddError(parsed.error.issues[0]?.message ?? "Enter a category name.");
      return;
    }
    setAddError(null);
    create.mutate(
      { name: parsed.data },
      {
        onSuccess: (category) => {
          onChange(category.id);
          cancel();
        },
        onError: (caught) => setAddError(describeApiError(caught).message),
      },
    );
  }

  function onNameKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      add();
    } else if (event.key === "Escape") {
      event.preventDefault();
      cancel();
    }
  }

  const newId = `${id}-new`;

  return (
    <div className="flex flex-col gap-2">
      <SelectField
        id={id}
        label="Category"
        labelSuffix="(optional)"
        options={options}
        placeholder={categories.isPending ? "Loading categories…" : "No category"}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        error={error ?? (categories.isError ? "We couldn't load your categories." : undefined)}
        disabled={disabled}
      />
      {canCreate && !disabled ? (
        adding ? (
          <div className="rounded-xl border border-slate-200 bg-surface-2/60 p-3">
            <label htmlFor={newId} className="text-sm font-semibold text-foreground">
              New category name
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id={newId}
                value={name}
                autoFocus
                autoComplete="off"
                onChange={(event) => setName(event.target.value)}
                onKeyDown={onNameKeyDown}
                aria-invalid={addError ? true : undefined}
                aria-describedby={addError ? `${newId}-error` : undefined}
                placeholder="e.g. Snacks, Personal care"
                className={cn(inputClass, "h-11")}
              />
              <Button type="button" onClick={add} disabled={create.isPending} className="h-11">
                <Check aria-hidden="true" />
                {create.isPending ? "Adding…" : "Add"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={cancel}
                disabled={create.isPending}
                className="h-11"
                aria-label="Cancel adding a category"
              >
                <X aria-hidden="true" />
              </Button>
            </div>
            {addError ? (
              <p id={`${newId}-error`} className="mt-2 text-sm font-medium text-destructive">
                {addError}
              </p>
            ) : null}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="inline-flex min-h-9 w-fit items-center gap-1.5 rounded-lg px-1 text-sm font-semibold text-primary-dark hover:underline"
          >
            <Plus aria-hidden="true" className="size-4" />
            Add category
          </button>
        )
      ) : null}
    </div>
  );
}
