"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Phone, Search, UserPlus, UserRound, X } from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";

import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/forms/text-field";
import { CustomerFormDialog } from "@/features/customers/components/customer-form-dialog";
import {
  AvenzaAccountBadge,
  KhataBalanceText,
} from "@/features/customers/components/customer-bits";
import { customerQueries } from "@/features/customers/queries";
import {
  customerSearchParams,
  formatPhone,
  isCompletePhone,
  type ShopCustomer,
} from "@/features/customers/schemas";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { describeApiError, isApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { normalisePhoneInput } from "@/validations/common";

import type { DraftCustomer } from "../../pos-draft";

interface CustomerPickerProps {
  shopId: string;
  value: DraftCustomer;
  onChange: (customer: DraftCustomer) => void;
  /** customer.view: search the shop's customers. */
  canSearch: boolean;
  /** customer.create: quick-add a new customer. */
  canCreate: boolean;
  walkinPhoneError?: string | undefined;
  /** customer_required_for_due, shown next to the customer. */
  customerError?: string | undefined;
}

/**
 * Who the bill is for: search the shop's customers by phone or name (debounced),
 * Enter on a full phone number looks it up exactly; pick one to see their khata
 * balance and AVENZA badge. Without a match: quick-add (customer.create) or
 * bill a walk-in with an optional name and phone.
 */
export function CustomerPicker({
  shopId,
  value,
  onChange,
  canSearch,
  canCreate,
  walkinPhoneError,
  customerError,
}: CustomerPickerProps) {
  const [adding, setAdding] = useState(false);
  const [prefill, setPrefill] = useState<{ phone?: string; name?: string }>({});

  if (value.kind === "existing") {
    const customer = value.customer;
    return (
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-surface-2/60 p-3">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-primary-dark">
              <UserRound aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-foreground">{customer.name}</p>
              <p className="text-sm text-muted-foreground">
                {customer.phone ? formatPhone(customer.phone) : "No phone"}
                {customer.stats.billCount > 0
                  ? ` · ${customer.stats.billCount.toLocaleString("en-IN")} bills`
                  : ""}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
                <KhataBalanceText balancePaise={customer.khataBalancePaise} />
                {customer.hasAvenzaAccount ? <AvenzaAccountBadge /> : null}
              </div>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onChange({ kind: "walkin", name: "", phone: "" })}
          >
            <X aria-hidden="true" />
            Change<span className="sr-only"> customer</span>
          </Button>
        </div>
        {customerError ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {customerError}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {canSearch ? (
        <CustomerSearch
          shopId={shopId}
          onSelect={(customer) => onChange({ kind: "existing", customer })}
          canCreate={canCreate}
          onAddNew={(text) => {
            const phone = normalisePhoneInput(text.trim());
            setPrefill(
              isCompletePhone(phone) ? { phone } : text.trim() ? { name: text.trim() } : {},
            );
            setAdding(true);
          }}
          onWalkinPhone={(phone) => onChange({ ...value, phone })}
        />
      ) : null}

      <fieldset className="rounded-xl border border-dashed border-slate-300 p-3">
        <legend className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          Walk-in customer (optional)
        </legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="walkin-name" className="text-sm font-medium text-foreground">
              Name
            </label>
            <input
              id="walkin-name"
              value={value.name}
              autoComplete="off"
              onChange={(event) => onChange({ ...value, name: event.target.value })}
              className={cn(inputClass, "h-11")}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="walkin-phone" className="text-sm font-medium text-foreground">
              Phone
            </label>
            <input
              id="walkin-phone"
              type="tel"
              inputMode="tel"
              autoComplete="off"
              value={value.phone}
              aria-invalid={walkinPhoneError ? true : undefined}
              aria-describedby={walkinPhoneError ? "walkin-phone-error" : undefined}
              onChange={(event) => onChange({ ...value, phone: event.target.value })}
              className={cn(inputClass, "h-11")}
            />
            {walkinPhoneError ? (
              <p id="walkin-phone-error" className="text-sm font-medium text-destructive">
                {walkinPhoneError}
              </p>
            ) : null}
          </div>
        </div>
        {canCreate ? (
          <Button
            type="button"
            variant="link"
            className="mt-1 h-auto px-0"
            onClick={() => {
              setPrefill({
                ...(value.name.trim() ? { name: value.name.trim() } : {}),
                ...(value.phone.trim() ? { phone: value.phone.trim() } : {}),
              });
              setAdding(true);
            }}
          >
            <UserPlus aria-hidden="true" />
            Save as a customer
          </Button>
        ) : null}
      </fieldset>

      {customerError ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {customerError}
        </p>
      ) : null}

      {canCreate ? (
        <CustomerFormDialog
          shopId={shopId}
          mode="create"
          prefill={prefill}
          open={adding}
          onOpenChange={setAdding}
          onSaved={(customer) => onChange({ kind: "existing", customer })}
        />
      ) : null}
    </div>
  );
}

function CustomerSearch({
  shopId,
  onSelect,
  canCreate,
  onAddNew,
  onWalkinPhone,
}: {
  shopId: string;
  onSelect: (customer: ShopCustomer) => void;
  canCreate: boolean;
  onAddNew: (text: string) => void;
  onWalkinPhone: (phone: string) => void;
}) {
  const id = `customer-search-${useId()}`;
  const listId = `${id}-list`;
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [notFound, setNotFound] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [lookingUp, setLookingUp] = useState(false);

  const term = useDebouncedValue(text.trim(), 250);
  const search = useQuery({
    ...customerQueries.list(shopId, customerSearchParams(term)),
    enabled: open && term.length >= 2,
  });
  const results = term.length >= 2 && search.data ? search.data.data : [];
  const showList = open && term.length >= 2;

  function choose(customer: ShopCustomer) {
    onSelect(customer);
    setText("");
    setOpen(false);
    setActive(-1);
    setNotFound(null);
  }

  async function lookup(phone: string) {
    setLookingUp(true);
    setMessage(null);
    setNotFound(null);
    try {
      choose(await queryClient.fetchQuery(customerQueries.lookup(shopId, phone)));
    } catch (caught) {
      if (isApiError(caught) && caught.code === "not_found") {
        setNotFound(phone);
        setOpen(false);
      } else {
        setMessage(describeApiError(caught).message);
      }
    } finally {
      setLookingUp(false);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      if (results.length) setActive((index) => (index + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (results.length) setActive((index) => (index <= 0 ? results.length - 1 : index - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const highlighted = active >= 0 ? results[active] : undefined;
      if (highlighted) return choose(highlighted);
      const value = normalisePhoneInput(text.trim());
      if (isCompletePhone(value)) void lookup(value);
      else if (results.length === 1 && results[0]) choose(results[0]);
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
    }
  }

  const activeId =
    showList && active >= 0 && results[active] ? `${id}-option-${active}` : undefined;

  return (
    <div className="relative">
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-foreground">
        Find a customer
      </label>
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          aria-describedby={`${id}-hint`}
          autoComplete="off"
          value={text}
          placeholder="Phone number or name"
          onChange={(event) => {
            setText(event.target.value);
            setOpen(true);
            setActive(-1);
            setNotFound(null);
            setMessage(null);
          }}
          onFocus={() => text.trim() && setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          className="h-11 w-full rounded-xl border border-input bg-card pr-10 pl-10 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 focus-visible:outline-none sm:text-sm"
        />
        <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-muted-foreground">
          {lookingUp || (showList && search.isFetching) ? (
            <Loader2 aria-hidden="true" className="size-4 animate-spin" />
          ) : (
            <Phone aria-hidden="true" className="size-4" />
          )}
        </span>
      </div>
      <p id={`${id}-hint`} className="mt-1 text-xs text-muted-foreground">
        Type a name or phone. Enter on a full phone number finds that customer.
      </p>
      {message ? (
        <p role="alert" className="mt-1 text-sm font-medium text-destructive">
          {message}
        </p>
      ) : null}
      {notFound ? (
        <div
          role="status"
          className="mt-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm"
        >
          <p className="font-medium text-amber-900">No customer with {formatPhone(notFound)}.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {canCreate ? (
              <Button type="button" size="sm" onClick={() => onAddNew(notFound)}>
                <UserPlus aria-hidden="true" />
                Add as new customer
              </Button>
            ) : null}
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                onWalkinPhone(notFound);
                setNotFound(null);
                setText("");
              }}
            >
              Bill as walk-in
            </Button>
          </div>
        </div>
      ) : null}
      <ul
        id={listId}
        role="listbox"
        aria-label="Matching customers"
        hidden={!showList}
        className="absolute inset-x-0 top-[4.75rem] z-40 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-popover p-1 shadow-lg"
      >
        {showList && results.length === 0 ? (
          <li role="presentation" className="px-3 py-3 text-sm text-muted-foreground">
            {search.isFetching ? "Searching…" : "No matching customers."}
          </li>
        ) : null}
        {showList
          ? results.map((customer, index) => (
              <li
                key={customer.id}
                id={`${id}-option-${index}`}
                role="option"
                aria-selected={index === active}
                onMouseDown={(event) => {
                  event.preventDefault();
                  choose(customer);
                }}
                onMouseEnter={() => setActive(index)}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2",
                  index === active ? "bg-accent" : "hover:bg-surface-2",
                )}
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{customer.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {customer.phone ? formatPhone(customer.phone) : "No phone"}
                  </span>
                </span>
                <KhataBalanceText balancePaise={customer.khataBalancePaise} className="text-xs" />
              </li>
            ))
          : null}
        {showList && canCreate ? (
          <li role="presentation" className="border-t border-slate-100 p-1">
            <button
              type="button"
              onMouseDown={(event) => {
                event.preventDefault();
                setOpen(false);
                onAddNew(text);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold text-primary-dark hover:bg-accent"
            >
              <UserPlus aria-hidden="true" className="size-4" />
              Add new customer
            </button>
          </li>
        ) : null}
      </ul>
    </div>
  );
}
