import { z } from "zod";

import { shopRoleSchema } from "@/features/auth/schemas";
import { optionalPhoneInputSchema } from "@/validations/common";

/* Employee shapes (M2 contract). */

function nullable<T extends z.ZodType>(schema: T) {
  return schema.nullish().transform((value) => value ?? null);
}

export const permissionOverridesSchema = z.object({
  grant: z.array(z.string()),
  revoke: z.array(z.string()),
});
export type PermissionOverrides = z.infer<typeof permissionOverridesSchema>;

export const employeeStatusSchema = z.enum(["invited", "active", "disabled"]);
export type EmployeeStatus = z.infer<typeof employeeStatusSchema>;

export const employeeSchema = z.object({
  membershipId: z.string().min(1),
  userId: nullable(z.string()),
  name: z.string(),
  email: z.string(),
  phone: nullable(z.string()),
  role: shopRoleSchema,
  status: employeeStatusSchema,
  /** Effective permissions (role defaults with overrides applied). */
  permissions: z.array(z.string()),
  overrides: permissionOverridesSchema,
  invitedAt: z.string(),
  joinedAt: nullable(z.string()),
});
export type Employee = z.infer<typeof employeeSchema>;
export const employeeListSchema = z.array(employeeSchema);

export const permissionOptionSchema = z.object({
  key: z.string().min(1),
  label: z.string(),
  description: z.string(),
  defaultOn: z.boolean(),
});
export type PermissionOption = z.infer<typeof permissionOptionSchema>;
export const permissionOptionListSchema = z.array(permissionOptionSchema);

export const EMPLOYEE_STATUS_FILTERS = ["all", "active", "invited", "disabled"] as const;
export type EmployeeStatusFilter = (typeof EMPLOYEE_STATUS_FILTERS)[number];

export interface CreateEmployeeBody {
  name: string;
  email: string;
  phone?: string;
  overrides?: PermissionOverrides;
}

/* Add employee form. */

export const addEmployeeFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter the employee's full name.")
    .max(100, "Use at most 100 characters."),
  email: z
    .string()
    .trim()
    .min(1, "Enter their email. The invitation is sent here.")
    .pipe(z.email("Enter a valid email address.")),
  phone: optionalPhoneInputSchema,
});
export type AddEmployeeFormInput = z.input<typeof addEmployeeFormSchema>;
export type AddEmployeeFormOutput = z.output<typeof addEmployeeFormSchema>;
