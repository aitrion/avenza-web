import { z } from "zod";

import { apiRequest } from "@/lib/api";

import {
  employeeListSchema,
  employeeSchema,
  permissionOptionListSchema,
  type CreateEmployeeBody,
  type Employee,
  type EmployeeStatusFilter,
  type PermissionOption,
  type PermissionOverrides,
} from "./schemas";

/* Shop employees (M2 contract). Reads need staff.view, writes staff.manage. */

const noContent = z.unknown();

function employeesPath(shopId: string): string {
  return `/shops/${encodeURIComponent(shopId)}/employees`;
}

function employeePath(shopId: string, membershipId: string): string {
  return `${employeesPath(shopId)}/${encodeURIComponent(membershipId)}`;
}

export async function listEmployees(
  shopId: string,
  status: EmployeeStatusFilter,
  signal?: AbortSignal,
): Promise<Employee[]> {
  return (
    await apiRequest(employeesPath(shopId), employeeListSchema, {
      signal,
      query: { status: status === "all" ? undefined : status },
    })
  ).data;
}

export async function getPermissionOptions(
  shopId: string,
  signal?: AbortSignal,
): Promise<PermissionOption[]> {
  return (
    await apiRequest(`${employeesPath(shopId)}/permission-options`, permissionOptionListSchema, {
      signal,
    })
  ).data;
}

export async function createEmployee(shopId: string, body: CreateEmployeeBody): Promise<Employee> {
  return (await apiRequest(employeesPath(shopId), employeeSchema, { method: "POST", body })).data;
}

export async function updateEmployeeOverrides(
  shopId: string,
  membershipId: string,
  overrides: PermissionOverrides,
): Promise<Employee> {
  return (
    await apiRequest(employeePath(shopId, membershipId), employeeSchema, {
      method: "PATCH",
      body: { overrides },
    })
  ).data;
}

export async function disableEmployee(shopId: string, membershipId: string): Promise<Employee> {
  return (
    await apiRequest(`${employeePath(shopId, membershipId)}/disable`, employeeSchema, {
      method: "POST",
    })
  ).data;
}

export async function enableEmployee(shopId: string, membershipId: string): Promise<Employee> {
  return (
    await apiRequest(`${employeePath(shopId, membershipId)}/enable`, employeeSchema, {
      method: "POST",
    })
  ).data;
}

/** 202 */
export async function resendEmployeeInvite(shopId: string, membershipId: string): Promise<void> {
  await apiRequest(`${employeePath(shopId, membershipId)}/resend-invite`, noContent, {
    method: "POST",
  });
}
