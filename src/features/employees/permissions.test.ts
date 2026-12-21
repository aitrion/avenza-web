import {
  defaultToggles,
  hasOverrides,
  overridesFromToggles,
  togglesForEmployee,
} from "./permissions";
import type { PermissionOption } from "./schemas";

const OPTIONS: PermissionOption[] = [
  { key: "customer.create", label: "Add customers", description: "", defaultOn: true },
  { key: "bill.discount", label: "Give discounts", description: "", defaultOn: false },
  { key: "khata.view", label: "See khata", description: "", defaultOn: true },
];

describe("employee permission toggles", () => {
  it("starts a new employee on the defaults, with no overrides", () => {
    const toggles = defaultToggles(OPTIONS);
    expect(toggles).toEqual({
      "customer.create": true,
      "bill.discount": false,
      "khata.view": true,
    });
    const overrides = overridesFromToggles(OPTIONS, toggles);
    expect(overrides).toEqual({ grant: [], revoke: [] });
    expect(hasOverrides(overrides)).toBe(false);
  });

  it("grants what is on but off by default and revokes what is off but on by default", () => {
    const overrides = overridesFromToggles(OPTIONS, {
      "customer.create": false,
      "bill.discount": true,
      "khata.view": true,
    });
    expect(overrides).toEqual({ grant: ["bill.discount"], revoke: ["customer.create"] });
    expect(hasOverrides(overrides)).toBe(true);
  });

  it("ignores keys that are not permission options (no escalation)", () => {
    expect(overridesFromToggles(OPTIONS, { "staff.manage": true, "bill.discount": false })).toEqual(
      { grant: [], revoke: [] },
    );
  });

  it("reads an existing employee's toggles from their effective permissions", () => {
    expect(
      togglesForEmployee(OPTIONS, { permissions: ["shop.view", "bill.discount", "khata.view"] }),
    ).toEqual({ "customer.create": false, "bill.discount": true, "khata.view": true });
  });
});
