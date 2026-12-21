import type { Employee, PermissionOption, PermissionOverrides } from "./schemas";

/** Which option keys are switched on: key → on/off. */
export type PermissionToggles = Record<string, boolean>;

/** A new employee starts with each option's default. */
export function defaultToggles(options: readonly PermissionOption[]): PermissionToggles {
  return Object.fromEntries(options.map((option) => [option.key, option.defaultOn]));
}

/** An existing employee's toggles, from their effective permissions. */
export function togglesForEmployee(
  options: readonly PermissionOption[],
  employee: Pick<Employee, "permissions">,
): PermissionToggles {
  return Object.fromEntries(
    options.map((option) => [option.key, employee.permissions.includes(option.key)]),
  );
}

/**
 * The overrides for a set of toggles, relative to the role defaults: switched on
 * but off by default → grant; switched off but on by default → revoke. Only
 * permission-options keys are ever sent, so nothing can be escalated beyond
 * them. The result is the complete override set (it replaces the old one).
 */
export function overridesFromToggles(
  options: readonly PermissionOption[],
  toggles: PermissionToggles,
): PermissionOverrides {
  const grant: string[] = [];
  const revoke: string[] = [];
  for (const option of options) {
    const on = toggles[option.key] ?? option.defaultOn;
    if (on && !option.defaultOn) grant.push(option.key);
    if (!on && option.defaultOn) revoke.push(option.key);
  }
  return { grant, revoke };
}

export function hasOverrides(overrides: PermissionOverrides): boolean {
  return overrides.grant.length > 0 || overrides.revoke.length > 0;
}
