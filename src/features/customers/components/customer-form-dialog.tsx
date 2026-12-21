"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus, Save } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { useToast } from "@/components/feedback/toast";
import { FormAlert } from "@/components/forms/form-alert";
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
import { applyServerFieldErrors } from "@/features/auth/form-errors";
import { describeApiError, isApiError } from "@/lib/api";

import { useCreateCustomerMutation, useUpdateCustomerMutation } from "../hooks";
import {
  CUSTOMER_FORM_FIELDS,
  customerFormSchema,
  customerToForm,
  emptyCustomerForm,
  toCreateCustomerBody,
  toUpdateCustomerBody,
  type CustomerFormInput,
  type CustomerFormOutput,
  type ShopCustomer,
} from "../schemas";

type Props = {
  shopId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called with the saved customer (e.g. the POS selects it). */
  onSaved?: (customer: ShopCustomer) => void;
} & (
  | { mode: "create"; prefill?: Partial<CustomerFormInput>; customer?: undefined }
  | { mode: "edit"; customer: ShopCustomer; prefill?: undefined }
);

/**
 * Add a shop customer (customer.create) or edit one (customer.manage). Used on
 * the customers page, the customer profile and the POS quick-add.
 */
export function CustomerFormDialog(props: Props) {
  const { shopId, open, onOpenChange, onSaved, mode } = props;
  if (mode === "edit") {
    return (
      <EditCustomerDialog
        key={props.customer.updatedAt}
        shopId={shopId}
        open={open}
        onOpenChange={onOpenChange}
        onSaved={onSaved}
        customer={props.customer}
      />
    );
  }
  return (
    <CreateCustomerDialog
      key={JSON.stringify(props.prefill ?? {})}
      shopId={shopId}
      open={open}
      onOpenChange={onOpenChange}
      onSaved={onSaved}
      prefill={props.prefill}
    />
  );
}

interface InnerProps {
  shopId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: ((customer: ShopCustomer) => void) | undefined;
}

function CreateCustomerDialog({
  prefill,
  ...rest
}: InnerProps & { prefill?: Partial<CustomerFormInput> | undefined }) {
  const create = useCreateCustomerMutation(rest.shopId);
  return (
    <CustomerDialogForm
      {...rest}
      title="Add customer"
      description="Save the customer so their bills and khata stay together."
      submitLabel="Add customer"
      pendingLabel="Adding…"
      defaults={emptyCustomerForm(prefill)}
      pending={create.isPending}
      onReset={() => create.reset()}
      submit={(values) => create.mutateAsync(toCreateCustomerBody(values))}
      successMessage={(customer) => `${customer.name} added.`}
      create
    />
  );
}

function EditCustomerDialog({ customer, ...rest }: InnerProps & { customer: ShopCustomer }) {
  const update = useUpdateCustomerMutation(rest.shopId, customer.id);
  return (
    <CustomerDialogForm
      {...rest}
      title="Edit customer"
      description={customer.name}
      submitLabel="Save changes"
      pendingLabel="Saving…"
      defaults={customerToForm(customer)}
      pending={update.isPending}
      onReset={() => update.reset()}
      submit={async (values) => {
        const body = toUpdateCustomerBody(values, customer);
        if (Object.keys(body).length === 0) return customer;
        return update.mutateAsync(body);
      }}
      successMessage={() => "Customer details saved."}
    />
  );
}

interface FormProps extends InnerProps {
  title: string;
  description: string;
  submitLabel: string;
  pendingLabel: string;
  defaults: CustomerFormInput;
  pending: boolean;
  onReset: () => void;
  submit: (values: CustomerFormOutput) => Promise<ShopCustomer>;
  successMessage: (customer: ShopCustomer) => string;
  create?: boolean;
}

function CustomerDialogForm({
  open,
  onOpenChange,
  onSaved,
  title,
  description,
  submitLabel,
  pendingLabel,
  defaults,
  pending,
  onReset,
  submit,
  successMessage,
  create = false,
}: FormProps) {
  const { notify } = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<CustomerFormInput, unknown, CustomerFormOutput>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: defaults,
  });
  const { errors } = form.formState;

  function close(next: boolean) {
    if (!next) {
      form.reset(defaults);
      setFormError(null);
      onReset();
    }
    onOpenChange(next);
  }

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const saved = await submit(values);
      notify(successMessage(saved));
      onSaved?.(saved);
      close(false);
    } catch (caught) {
      if (isApiError(caught) && caught.code === "phone_taken") {
        form.setError("phone", {
          type: "server",
          message: "Another customer of this shop already has this phone number.",
        });
        return;
      }
      if (!applyServerFieldErrors(form.setError, caught, CUSTOMER_FORM_FIELDS)) {
        setFormError(describeApiError(caught).message);
      }
    }
  });

  return (
    <Dialog open={open} onOpenChange={(next) => (pending ? undefined : close(next))}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={onSubmit} aria-label={title} className="flex flex-col gap-4">
          <TextField
            id="customer-name"
            label="Name"
            labelSuffix="*"
            autoComplete="off"
            autoFocus
            error={errors.name?.message}
            {...form.register("name")}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              id="customer-phone"
              label="Phone"
              labelSuffix="(optional)"
              type="tel"
              inputMode="tel"
              autoComplete="off"
              hint="Bills reach their AVENZA account when the phone matches."
              error={errors.phone?.message}
              {...form.register("phone")}
            />
            <TextField
              id="customer-email"
              label="Email"
              labelSuffix="(optional)"
              type="email"
              autoComplete="off"
              error={errors.email?.message}
              {...form.register("email")}
            />
          </div>
          <TextareaField
            id="customer-address"
            label="Address"
            labelSuffix="(optional)"
            rows={2}
            error={errors.address?.message}
            {...form.register("address")}
          />
          <TextField
            id="customer-gstin"
            label="GSTIN"
            labelSuffix="(optional, for business customers)"
            autoComplete="off"
            className="uppercase"
            error={errors.gstin?.message}
            {...form.register("gstin")}
          />
          <TextareaField
            id="customer-notes"
            label="Notes"
            labelSuffix="(optional)"
            rows={2}
            error={errors.notes?.message}
            {...form.register("notes")}
          />
          {formError ? <FormAlert>{formError}</FormAlert> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => close(false)} disabled={pending}>
              Cancel
            </Button>
            <SubmitButton pending={pending} pendingLabel={pendingLabel} className="sm:w-auto">
              {create ? <UserPlus aria-hidden="true" /> : <Save aria-hidden="true" />}
              {submitLabel}
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
