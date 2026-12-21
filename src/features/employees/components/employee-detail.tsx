"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Ban,
  Mail,
  Phone,
  PlayCircle,
  Save,
  Send,
  ShieldCheck,
  Undo2,
  UserRound,
} from "lucide-react";
import type { Route } from "next";
import { useState, type FormEvent } from "react";

import { CardTitle, DashCard } from "@/components/dashboard";
import { DetailItem, DetailList } from "@/components/data/detail-list";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { useToast } from "@/components/feedback/toast";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { BackLink } from "@/components/layout/back-link";
import { EmptyState, LoadingState, PermissionDeniedState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { hasPermission, PERMISSIONS } from "@/features/auth/permissions";
import { useActiveMembership } from "@/hooks/use-active-membership";
import { describeApiError } from "@/lib/api";
import { formatDateTime } from "@/lib/format/date";

import {
  useResendEmployeeInviteMutation,
  useSetEmployeeEnabledMutation,
  useUpdateEmployeeOverridesMutation,
} from "../hooks";
import { overridesFromToggles, togglesForEmployee, type PermissionToggles } from "../permissions";
import { employeeQueries } from "../queries";
import type { Employee, PermissionOption } from "../schemas";
import { EmployeeRoleBadge } from "./employee-role-badge";
import { EmployeeStatusBadge } from "./employee-status-badge";
import { PermissionTogglesList } from "./permission-toggles";

/**
 * /business/[shopId]/employees/[membershipId]. There is no single-employee
 * endpoint, so the person comes from the shop's employee list.
 */
export function EmployeeDetail({ shopId, membershipId }: { shopId: string; membershipId: string }) {
  const { membership, memberships } = useActiveMembership();
  const canView = hasPermission(membership, PERMISSIONS.staffView);
  const employees = useQuery({ ...employeeQueries.list(shopId), enabled: canView });
  const back = <BackLink href={`/business/${shopId}/employees` as Route}>All employees</BackLink>;

  if (memberships === undefined) return <LoadingState label="Loading shop…" rows={6} />;
  if (!membership || !canView) {
    return (
      <div className="space-y-5">
        {back}
        <PermissionDeniedState title="You can't see this shop's employees" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {back}
      <QueryState
        query={employees}
        errorTitle="We couldn't load this employee"
        loading={<LoadingState label="Loading employee…" rows={6} />}
      >
        {(list) => {
          const employee = list.find((item) => item.membershipId === membershipId);
          if (!employee) {
            return (
              <EmptyState
                icon={UserRound}
                title="Employee not found"
                description="They may have been removed, or the link is for another shop."
              />
            );
          }
          return (
            <EmployeeDetailBody
              key={`${employee.membershipId}:${employee.status}`}
              shopId={shopId}
              employee={employee}
              canManage={hasPermission(membership, PERMISSIONS.staffManage)}
            />
          );
        }}
      </QueryState>
    </div>
  );
}

function EmployeeDetailBody({
  shopId,
  employee,
  canManage,
}: {
  shopId: string;
  employee: Employee;
  canManage: boolean;
}) {
  const { notify } = useToast();
  const isOwner = employee.role === "owner";
  const editable = canManage && !isOwner;
  const disabled = employee.status === "disabled";
  const [confirmOpen, setConfirmOpen] = useState(false);
  const setEnabled = useSetEmployeeEnabledMutation(shopId, employee.membershipId);
  const resend = useResendEmployeeInviteMutation(shopId, employee.membershipId);

  function toggleEnabled() {
    setEnabled.mutate(disabled, {
      onSuccess: (updated) => {
        setConfirmOpen(false);
        notify(
          updated.status === "disabled"
            ? `${updated.name} can no longer sign in to this shop.`
            : `${updated.name} can work in this shop again.`,
        );
      },
    });
  }

  function resendInvite() {
    resend.mutate(undefined, {
      onSuccess: () => notify(`Invitation sent again to ${employee.email}.`),
      onError: (error) => notify(describeApiError(error).message, { tone: "error" }),
    });
  }

  return (
    <>
      <div className="flex flex-col gap-4 card-surface p-4 sm:flex-row sm:items-start sm:justify-between sm:p-6">
        <div className="flex min-w-0 items-center gap-4">
          <span
            aria-hidden="true"
            className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-primary to-primary-dark text-xl font-bold text-white shadow-brand"
          >
            {employee.name.trim().charAt(0).toUpperCase() || "?"}
          </span>
          <div className="min-w-0">
            <h1 className="text-[clamp(1.375rem,1vw+1.1rem,1.875rem)] leading-tight break-words">
              {employee.name}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <EmployeeRoleBadge role={employee.role} />
              <EmployeeStatusBadge status={employee.status} />
            </div>
          </div>
        </div>
        {editable ? (
          <div className="flex flex-wrap gap-2 sm:justify-end">
            {employee.status === "invited" ? (
              <Button variant="outline" onClick={resendInvite} disabled={resend.isPending}>
                <Send aria-hidden="true" />
                {resend.isPending ? "Sending…" : "Resend invitation"}
              </Button>
            ) : null}
            {disabled ? (
              <Button onClick={() => setConfirmOpen(true)}>
                <PlayCircle aria-hidden="true" />
                Enable
              </Button>
            ) : (
              <Button variant="destructive" onClick={() => setConfirmOpen(true)}>
                <Ban aria-hidden="true" />
                Disable
              </Button>
            )}
          </div>
        ) : null}
      </div>

      {isOwner ? (
        <FormAlert tone="info" title="Owners have every permission">
          An owner can&apos;t be edited or disabled here.
        </FormAlert>
      ) : null}
      {disabled ? (
        <FormAlert title="This employee is disabled">
          They can&apos;t sign in to this shop until you enable them again.
        </FormAlert>
      ) : null}

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
        <DashCard aria-labelledby="employee-contact-title" className="lg:col-span-1">
          <CardTitle id="employee-contact-title" title="Contact" />
          <DetailList className="mt-4" columns={1}>
            <DetailItem label="Email">
              <a
                href={`mailto:${employee.email}`}
                className="inline-flex items-center gap-1.5 break-all text-primary-dark hover:underline"
              >
                <Mail aria-hidden="true" className="size-4 shrink-0" />
                {employee.email}
              </a>
            </DetailItem>
            <DetailItem label="Mobile number">
              {employee.phone ? (
                <a
                  href={`tel:${employee.phone}`}
                  className="inline-flex items-center gap-1.5 text-primary-dark hover:underline"
                >
                  <Phone aria-hidden="true" className="size-4 shrink-0" />
                  {employee.phone}
                </a>
              ) : null}
            </DetailItem>
            <DetailItem label="Invited">{formatDateTime(employee.invitedAt)}</DetailItem>
            <DetailItem label="Joined">
              {employee.joinedAt ? formatDateTime(employee.joinedAt) : "Not yet"}
            </DetailItem>
          </DetailList>
        </DashCard>

        <div className="lg:col-span-2">
          {isOwner ? null : (
            <PermissionsCard shopId={shopId} employee={employee} editable={editable} />
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          setConfirmOpen(open);
          if (!open) setEnabled.reset();
        }}
        title={disabled ? `Enable ${employee.name}?` : `Disable ${employee.name}?`}
        description={
          disabled
            ? "They can sign in and work in this shop again with their saved permissions."
            : "They are signed out of this shop on their next action and can't sign in to it until you enable them. Their bills stay on record."
        }
        confirmLabel={disabled ? "Enable" : "Disable"}
        pendingLabel={disabled ? "Enabling…" : "Disabling…"}
        destructive={!disabled}
        pending={setEnabled.isPending}
        error={setEnabled.isError ? describeApiError(setEnabled.error).message : null}
        onConfirm={toggleEnabled}
      />
    </>
  );
}

function PermissionsCard({
  shopId,
  employee,
  editable,
}: {
  shopId: string;
  employee: Employee;
  editable: boolean;
}) {
  const options = useQuery(employeeQueries.permissionOptions(shopId));
  return (
    <DashCard aria-labelledby="employee-permissions-title">
      <CardTitle
        id="employee-permissions-title"
        title="Permissions"
        hint={editable ? "Switch what this person may do" : "Only the owner can change these"}
      />
      <div className="mt-4">
        <QueryState
          query={options}
          errorTitle="We couldn't load the permission choices"
          loading={<LoadingState label="Loading permissions…" rows={4} />}
          isEmpty={(list) => list.length === 0}
          empty={
            <EmptyState
              icon={ShieldCheck}
              title="Nothing to switch"
              description="Employees get the standard permissions."
            />
          }
        >
          {(list) => (
            <PermissionsForm
              key={employee.permissions.join(",")}
              shopId={shopId}
              employee={employee}
              options={list}
              editable={editable}
            />
          )}
        </QueryState>
      </div>
    </DashCard>
  );
}

function PermissionsForm({
  shopId,
  employee,
  options,
  editable,
}: {
  shopId: string;
  employee: Employee;
  options: PermissionOption[];
  editable: boolean;
}) {
  const { notify } = useToast();
  const saved = togglesForEmployee(options, employee);
  const [toggles, setToggles] = useState<PermissionToggles>(saved);
  const update = useUpdateEmployeeOverridesMutation(shopId, employee.membershipId);
  const dirty = options.some((option) => toggles[option.key] !== saved[option.key]);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    update.mutate(overridesFromToggles(options, toggles), {
      onSuccess: () => notify(`Permissions saved for ${employee.name}.`),
    });
  }

  return (
    <form onSubmit={save} aria-label={`Permissions for ${employee.name}`} className="space-y-4">
      <fieldset disabled={!editable || update.isPending} className="min-w-0">
        <legend className="sr-only">Permissions</legend>
        <PermissionTogglesList
          idPrefix={`employee-${employee.membershipId}`}
          options={options}
          value={toggles}
          onChange={setToggles}
          disabled={!editable}
        />
      </fieldset>
      {update.isError ? <FormAlert>{describeApiError(update.error).message}</FormAlert> : null}
      {editable ? (
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={!dirty || update.isPending}
            onClick={() => {
              setToggles(saved);
              update.reset();
            }}
          >
            <Undo2 aria-hidden="true" />
            Undo changes
          </Button>
          <SubmitButton
            pending={update.isPending}
            pendingLabel="Saving…"
            disabled={!dirty}
            className="sm:w-auto"
          >
            <Save aria-hidden="true" />
            Save permissions
          </SubmitButton>
        </div>
      ) : null}
    </form>
  );
}
