"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, ScanBarcode, Search } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent } from "react";

import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { describeApiError, isApiError } from "@/lib/api";
import { formatPaise } from "@/lib/format/money";
import { cn } from "@/lib/utils";

import { catalogQueries, productSearchParams } from "../queries";
import type { Product } from "../schemas";
import { ProductThumb, StockBadge } from "./product-bits";

export interface ProductSearchComboboxProps {
  shopId: string;
  /** Called with the chosen product (from the list, or an exact barcode/SKU match on Enter). */
  onSelect: (product: Product) => void;
  label?: string;
  /** Hide the visible label (it stays for screen readers). */
  hideLabel?: boolean;
  placeholder?: string;
  id?: string;
  autoFocus?: boolean;
  /** Empty the box after a pick, ready for the next scan (POS). Default true. */
  clearOnSelect?: boolean;
  /** Larger input for touch screens at the till. */
  size?: "default" | "lg";
  disabled?: boolean;
  className?: string;
}

/** Scanner input: one word of 3+ printable characters (a barcode or SKU). */
function looksLikeCode(value: string): boolean {
  return /^[\x21-\x7E]{3,64}$/.test(value);
}

/**
 * Product picker for the POS bill page (M4) and filters: type a name, brand or
 * SKU to search active products (debounced, GET …/products?q=), pick with the
 * mouse or arrow keys and Enter. Pressing Enter without choosing from the list
 * looks the text up as an exact barcode or SKU (GET …/products/lookup?code=),
 * so a barcode scanner, which types the code and presses Enter, adds the
 * product straight away. Follows the WAI-ARIA combobox pattern.
 */
export function ProductSearchCombobox({
  shopId,
  onSelect,
  label = "Find a product",
  hideLabel = false,
  placeholder = "Search by name or SKU, or scan a barcode",
  id: idProp,
  autoFocus = false,
  clearOnSelect = true,
  size = "default",
  disabled = false,
  className,
}: ProductSearchComboboxProps) {
  const generatedId = useId();
  const id = idProp ?? `product-search-${generatedId}`;
  const listId = `${id}-list`;
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [message, setMessage] = useState<string | null>(null);
  const [lookingUp, setLookingUp] = useState(false);

  const term = useDebouncedValue(text.trim(), 250);
  const search = useQuery({
    ...catalogQueries.products(shopId, productSearchParams(term)),
    enabled: open && term.length >= 1,
  });
  const results = term.length >= 1 && search.data ? search.data.data : [];
  const showList = open && term.length >= 1;

  function choose(product: Product) {
    onSelect(product);
    setMessage(null);
    setActive(-1);
    if (clearOnSelect) {
      setText("");
      setOpen(false);
    } else {
      setText(product.name);
      setOpen(false);
    }
    inputRef.current?.focus();
  }

  async function lookup(code: string) {
    setLookingUp(true);
    setMessage(null);
    try {
      const product = await queryClient.fetchQuery(catalogQueries.lookup(shopId, code));
      choose(product);
    } catch (caught) {
      if (isApiError(caught) && caught.code === "not_found") {
        // A single-word name ("parle") that isn't a code: one search match is the obvious pick.
        if (results.length === 1 && results[0]) {
          choose(results[0]);
          return;
        }
        setMessage(
          results.length > 0
            ? `No product has the code "${code}". Pick one from the list.`
            : `No product has the code "${code}".`,
        );
        setOpen(true);
      } else {
        setMessage(describeApiError(caught).message);
      }
    } finally {
      setLookingUp(false);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    switch (event.key) {
      case "ArrowDown": {
        event.preventDefault();
        setOpen(true);
        if (results.length > 0) setActive((index) => (index + 1) % results.length);
        break;
      }
      case "ArrowUp": {
        event.preventDefault();
        if (results.length > 0) {
          setActive((index) => (index <= 0 ? results.length - 1 : index - 1));
        }
        break;
      }
      case "Enter": {
        // Never submit a surrounding form.
        event.preventDefault();
        const highlighted = active >= 0 ? results[active] : undefined;
        if (highlighted) {
          choose(highlighted);
          return;
        }
        const value = text.trim();
        if (looksLikeCode(value)) {
          void lookup(value);
        } else if (results.length === 1 && results[0]) {
          choose(results[0]);
        } else if (value) {
          setOpen(true);
        }
        break;
      }
      case "Escape": {
        if (open) {
          event.preventDefault();
          setOpen(false);
          setActive(-1);
        } else if (text) {
          event.preventDefault();
          setText("");
          setMessage(null);
        }
        break;
      }
      default:
        break;
    }
  }

  const activeId =
    showList && active >= 0 && results[active] ? `${id}-option-${active}` : undefined;
  const busy = lookingUp || (showList && search.isFetching);

  return (
    <div className={cn("relative", className)}>
      <label
        htmlFor={id}
        className={cn("mb-2 block text-sm font-semibold text-foreground", hideLabel && "sr-only")}
      >
        {label}
      </label>
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          aria-describedby={message ? `${id}-message` : `${id}-hint`}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          autoFocus={autoFocus}
          disabled={disabled}
          value={text}
          placeholder={placeholder}
          onChange={(event) => {
            setText(event.target.value);
            setOpen(true);
            setActive(-1);
            setMessage(null);
          }}
          onFocus={() => {
            if (text.trim()) setOpen(true);
          }}
          onBlur={() => {
            setOpen(false);
            setActive(-1);
          }}
          onKeyDown={onKeyDown}
          className={cn(
            "w-full rounded-xl border border-input bg-card pr-10 pl-10 text-base text-foreground shadow-xs placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 focus-visible:outline-none disabled:opacity-60",
            size === "lg" ? "h-14 text-lg" : "h-11 sm:text-sm",
          )}
        />
        <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-muted-foreground">
          {busy ? (
            <Loader2 aria-hidden="true" className="size-4 animate-spin" />
          ) : (
            <ScanBarcode aria-hidden="true" className="size-4" />
          )}
        </span>
      </div>
      {message ? (
        <p
          id={`${id}-message`}
          role="alert"
          className="mt-1.5 text-sm font-medium text-destructive"
        >
          {message}
        </p>
      ) : (
        <p id={`${id}-hint`} className="sr-only">
          Type to search, use the arrow keys to choose and Enter to pick. Enter on a barcode or SKU
          picks the exact match.
        </p>
      )}
      <ul
        id={listId}
        role="listbox"
        aria-label="Matching products"
        hidden={!showList}
        className="absolute inset-x-0 top-full z-40 mt-1 max-h-80 overflow-y-auto rounded-xl border border-slate-200 bg-popover p-1 shadow-lg"
      >
        {showList && results.length === 0 ? (
          <li role="presentation" className="px-3 py-3 text-sm text-muted-foreground">
            {search.isPending || search.isFetching ? "Searching…" : "No matching products."}
          </li>
        ) : null}
        {showList
          ? results.map((product, index) => (
              <li
                key={product.id}
                id={`${id}-option-${index}`}
                role="option"
                aria-selected={index === active}
                // mousedown, not click: the input's blur would close the list first.
                onMouseDown={(event) => {
                  event.preventDefault();
                  choose(product);
                }}
                onMouseEnter={() => setActive(index)}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2",
                  index === active ? "bg-accent" : "hover:bg-surface-2",
                )}
              >
                <ProductThumb product={product} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-foreground">
                    {product.name}
                  </span>
                  <span className="block truncate font-mono text-xs text-muted-foreground">
                    {product.sku}
                    {product.barcode ? ` · ${product.barcode}` : ""}
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <span className="text-sm font-semibold text-foreground tabular-nums">
                    {formatPaise(product.sellingPricePaise)}
                  </span>
                  <StockBadge stock={product.stock} unit={product.unit} />
                </span>
              </li>
            ))
          : null}
      </ul>
    </div>
  );
}
