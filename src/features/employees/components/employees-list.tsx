"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Mail, Phone, UserPlus, Users } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useState } from "react";

import { FilterTabs } from "@/components/data/filter-tabs";
import {
  CardDetail,
  cardActionClass,
  DesktopTable,
  MobileCard,
  MobileList,
} from "@/components/data/mobile-list";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState, LoadingState, PermissionDeniedState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { hasPermission, PERMISSIONS } from "@/features/auth/permissions";
import { useActiveMembership } from "@/hooks/use-active-membership";
import { useListParams } from "@/hooks/use-list-params";
import { formatShortDate } from "@/lib/format/date";

import { employeeQueries } from "../queries";
import { EMPLOYEE_STATUS_FILTERS, type Employee, type EmployeeStatusFilter } from "../schemas";
import { AddEmployeeDialog } from "./add-employee-dialog";
import { EmployeeRoleBadge } from "./employee-role-badge";
import { EmployeeStatusBadge } from "./employee-status-badge";

const STATUS_TABS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "invited", label: "Invited" },
  { value: "disabled", label: "Disabled" },
] as const satisfies readonly { value: EmployeeStatusFilter; label: string }[];

export function employeeHref(shopId: string, membershipId: string): Route {
  return `/business/${shopId}/employees/${membershipId}` as Route;
}

/** "Joined 3 Mar 2026" or "Invited 1 Mar 2026". */
function memberSince(employee: Employee): string {
  return employee.joinedAt
    ? `Joined ${formatShortDate(employee.joinedAt)}`
    : `Invited ${formatShortDate(employee.invitedAt)}`;
}

/**
 * /business/[shopId]/employees: the shop's team. Needs staff.view; adding and
 * editing need staff.manage (usability only, the API authorises). Owners are
 * listed but never editable here.
 */
export function EmployeesList({ shopId }: { shopId: string }) {
  const { membership, memberships } = useActiveMembership();
  const canView = hasPermission(membership, PERMISSIONS.staffView);
  const canManage = hasPermission(membership, PERMISSIONS.staffManage);
  const { params, setParams } = useListParams(
    { status: "all" as EmployeeStatusFilter },
    { status: EMPLOYEE_STATUS_FILTERS },
  );
  const employees = useQuery({ ...employeeQueries.list(shopId, params.status), enabled: canView });
  const [addOpen, setAddOpen] = useState(false);

  if (memberships === undefined) return <LoadingState label="Loading shop…" rows={6} />;
  if (!membership || !canView) {
    return (
      <PermissionDeniedState
        title="You can't see this shop's employees"
        action={
          <Button asChild variant="outline">
            <Link href={`/business/${shopId}` as Route}>Back to the dashboard</Link>
          </Button>
        }
      />
    );
  }

  const filtered = params.status !== "all";
  const addButton = canManage ? (
    <Button onClick={() => setAddOpen(true)}>
      <UserPlus aria-hidden="true" />
      Add employee
    </Button>
  ) : null;

  return (
    <div className="space-y-5">
      <PageHeader
        icon={Users}
        title="Employees"
        description="Who works in your shop, and what each person can do."
        actions={addButton}
      />

      <FilterTabs
        label="Filter employees by status"
        tabs={STATUS_TABS}
        value={params.status}
        onChange={(status) => setParams({ status })}
      />

      <QueryState
        query={employees}
        errorTitle="We couldn't load employees"
        loading={<LoadingState label="Loading employees…" rows={5} />}
        isEmpty={(list) => list.length === 0}
        empty={
          <EmptyState
            icon={Users}
            title={filtered ? "No one here" : "No employees yet"}
            description={
              filtered
                ? "No one has this status. Try another filter."
                : "Invite your staff so they can bill customers and look up stock."
            }
            action={
              filtered ? (
                <Button variant="outline" onClick={() => setParams({ status: "all" })}>
                  Show everyone
                </Button>
              ) : (
                addButton
              )
            }
          />
        }
      >
        {(list) => (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {list.length === 1 ? "1 person" : `${list.length} people`}
            </p>
            <MobileList label="Employees">
              {list.map((employee) => (
                <EmployeeCard key={employee.membershipId} shopId={shopId} employee={employee} />
              ))}
            </MobileList>
            <DesktopTable>
              <table>
                <caption className="sr-only">Employees</caption>
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col">Contact</th>
                    <th scope="col">Role</th>
                    <th scope="col">Status</th>
                    <th scope="col">Since</th>
                    <th scope="col">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((employee) => (
                    <EmployeeRow key={employee.membershipId} shopId={shopId} employee={employee} />
                  ))}
                </tbody>
              </table>
            </DesktopTable>
          </div>
        )}
      </QueryState>

      {canManage ? (
        <AddEmployeeDialog
          shopId={shopId}
          shopName={membership.shopName}
          open={addOpen}
          onOpenChange={setAddOpen}
        />
      ) : null}
    </div>
  );
}

function EmployeeRow({ shopId, employee }: { shopId: string; employee: Employee }) {
  const isOwner = employee.role === "owner";
  return (
    <tr>
      <td>
        {isOwner ? (
          <span className="font-semibold text-foreground">{employee.name}</span>
        ) : (
          <Link
            href={employeeHref(shopId, employee.membershipId)}
            className="font-semibold text-foreground hover:text-primary-dark"
          >
            {employee.name}
          </Link>
        )}
      </td>
      <td>
        <p className="break-all text-foreground">{employee.email}</p>
        {employee.phone ? <p className="text-xs text-muted-foreground">{employee.phone}</p> : null}
      </td>
      <td>
        <EmployeeRoleBadge role={employee.role} />
      </td>
      <td>
        <EmployeeStatusBadge status={employee.status} />
      </td>
      <td className="whitespace-nowrap text-muted-foreground">{memberSince(employee)}</td>
      <td className="text-right">
        {isOwner ? (
          <span className="text-xs text-muted-foreground">Not editable</span>
        ) : (
          <Link
            href={employeeHref(shopId, employee.membershipId)}
            className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-primary-dark hover:bg-accent"
          >
            Manage
            <ChevronRight aria-hidden="true" className="size-4" />
            <span className="sr-only">{employee.name}</span>
          </Link>
        )}
      </td>
    </tr>
  );
}

function EmployeeCard({ shopId, employee }: { shopId: string; employee: Employee }) {
  const isOwner = employee.role === "owner";
  return (
    <MobileCard
      title={employee.name}
      subtitle={memberSince(employee)}
      badge={
        isOwner ? (
          <EmployeeRoleBadge role="owner" />
        ) : (
          <EmployeeStatusBadge status={employee.status} />
        )
      }
      actions={
        <>
          {isOwner ? null : (
            <Link href={employeeHref(shopId, employee.membershipId)} className={cardActionClass}>
              Manage
              <span className="sr-only">{employee.name}</span>
            </Link>
          )}
          {employee.phone ? (
            <a href={`tel:${employee.phone}`} className={cardActionClass}>
              <Phone aria-hidden="true" className="size-4" />
              Call
            </a>
          ) : null}
          <a href={`mailto:${employee.email}`} className={cardActionClass}>
            <Mail aria-hidden="true" className="size-4" />
            Email
          </a>
        </>
      }
    >
      <CardDetail label="Email" wide>
        {employee.email}
      </CardDetail>
      {employee.phone ? <CardDetail label="Mobile">{employee.phone}</CardDetail> : null}
    </MobileCard>
  );
}
