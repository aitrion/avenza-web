"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { useToast } from "@/components/feedback/toast";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { TextField } from "@/components/forms/text-field";
import { LoadingState } from "@/components/states";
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
import { describeApiError } from "@/lib/api";

import { useCreateEmployeeMutation } from "../hooks";
import {
  defaultToggles,
  hasOverrides,
  overridesFromToggles,
  type PermissionToggles,
} from "../permissions";
import { employeeQueries } from "../queries";
import {
  addEmployeeFormSchema,
  type AddEmployeeFormInput,
  type AddEmployeeFormOutput,
} from "../schemas";
import { PermissionTogglesList } from "./permission-toggles";

const EMPTY: AddEmployeeFormInput = { name: "", email: "", phone: "" };

interface AddEmployeeDialogProps {
  shopId: string;
  shopName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Invite an employee (POST …/employees): details, then the permission toggles. */
export function AddEmployeeDialog({
  shopId,
  shopName,
  open,
  onOpenChange,
}: AddEmployeeDialogProps) {
  const { notify } = useToast();
  const options = useQuery({ ...employeeQueries.permissionOptions(shopId), enabled: open });
  const create = useCreateEmployeeMutation(shopId);
  const [toggles, setToggles] = useState<PermissionToggles | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<AddEmployeeFormInput, unknown, AddEmployeeFormOutput>({
    resolver: zodResolver(addEmployeeFormSchema),
    defaultValues: EMPTY,
  });
  const { errors } = form.formState;
  const currentToggles = toggles ?? (options.data ? defaultToggles(options.data) : {});

  function close(next: boolean) {
    if (!next) {
      form.reset(EMPTY);
      setToggles(null);
      setFormError(null);
    }
    onOpenChange(next);
  }

  const onSubmit = form.handleSubmit(async ({ name, email, phone }) => {
    setFormError(null);
    const overrides = overridesFromToggles(options.data ?? [], currentToggles);
    try {
      const employee = await create.mutateAsync({
        name,
        email,
        ...(phone ? { phone } : {}),
        ...(hasOverrides(overrides) ? { overrides } : {}),
      });
      notify(`Invitation sent to ${employee.email}.`);
      close(false);
    } catch (error) {
      const info = describeApiError(error, {
        email_taken: "This person is already a member of this shop.",
      });
      if (info.code === "email_taken") {
        form.setError("email", { type: "server", message: info.message }, { shouldFocus: true });
      } else if (info.code === "phone_taken") {
        form.setError("phone", { type: "server", message: info.message }, { shouldFocus: true });
      } else if (!applyServerFieldErrors(form.setError, error, ["name", "email", "phone"])) {
        setFormError(info.message);
      }
    }
  });

  return (
    <Dialog open={open} onOpenChange={(next) => (create.isPending ? undefined : close(next))}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Add an employee</DialogTitle>
          <DialogDescription>
            We email them an invitation to {shopName}. They set a password and can start billing.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={onSubmit}
          className="flex flex-col gap-5"
          aria-label="Add employee"
        >
          <TextField
            id="employee-name"
            label="Full name"
            labelSuffix="*"
            autoComplete="off"
            error={errors.name?.message}
            {...form.register("name")}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              id="employee-email"
              label="Email"
              labelSuffix="*"
              type="email"
              inputMode="email"
              autoComplete="off"
              hint="Their login. The invitation goes here."
              error={errors.email?.message}
              {...form.register("email")}
            />
            <TextField
              id="employee-phone"
              label="Mobile number"
              labelSuffix="(optional)"
              type="tel"
              inputMode="tel"
              autoComplete="off"
              hint="Lets them sign in with their phone too."
              error={errors.phone?.message}
              {...form.register("phone")}
            />
          </div>
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-2 text-sm font-semibold text-foreground">Permissions</legend>
            {options.isPending ? (
              <LoadingState label="Loading permissions…" rows={3} />
            ) : options.isError ? (
              <FormAlert tone="info">
                We couldn&apos;t load the permission choices. The employee gets the standard
                permissions; you can change them later.
              </FormAlert>
            ) : (
              <PermissionTogglesList
                idPrefix="new-employee"
                options={options.data}
                value={currentToggles}
                onChange={setToggles}
              />
            )}
          </fieldset>
          {formError ? <FormAlert>{formError}</FormAlert> : null}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => close(false)}
              disabled={create.isPending}
            >
              Cancel
            </Button>
            <SubmitButton pending={create.isPending} pendingLabel="Sending…" className="sm:w-auto">
              <Send aria-hidden="true" />
              Send invitation
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
