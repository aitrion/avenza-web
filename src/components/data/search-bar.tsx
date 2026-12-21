"use client";

import { Search, X } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SearchBarProps {
  /** Visible to screen readers; shown as the placeholder hint too. */
  label: string;
  placeholder?: string;
  /** Initial value, e.g. from the URL. Change `key` to reset it from outside. */
  defaultValue?: string;
  /** Called with the trimmed value on Enter or the Search button; `""` on Clear. */
  onSearch: (value: string) => void;
  /** Optional filters (selects) between the input and the buttons. */
  filters?: ReactNode;
  className?: string;
}

/**
 * Search input with an optional filter slot (jai-mata-di admin `SearchBar`).
 * URL syncing stays with the page: pass `defaultValue` from the search params and
 * push the new params in `onSearch`.
 */
export function SearchBar({
  label,
  placeholder,
  defaultValue = "",
  onSearch,
  filters,
  className,
}: SearchBarProps) {
  const id = useId();
  const [value, setValue] = useState(defaultValue);

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(value.trim());
      }}
      className={cn("flex flex-col gap-3 card-surface p-3 sm:flex-row sm:p-4", className)}
    >
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <div className="relative flex-1">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          id={id}
          type="search"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={placeholder ?? label}
          className="h-11 w-full rounded-xl border border-input bg-card pr-3 pl-10 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 focus-visible:outline-none sm:text-sm"
        />
      </div>
      {filters}
      <div className="flex gap-2">
        <Button type="submit" className="h-11 flex-1 sm:flex-none">
          <Search aria-hidden="true" />
          Search
        </Button>
        {value ? (
          <Button
            type="button"
            variant="outline"
            className="h-11"
            onClick={() => {
              setValue("");
              onSearch("");
            }}
          >
            <X aria-hidden="true" />
            Clear
          </Button>
        ) : null}
      </div>
    </form>
  );
}

/** Classes for a native filter `<select>` inside the SearchBar's `filters` slot. */
export const filterSelectClass =
  "h-11 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 focus-visible:outline-none sm:w-auto";
