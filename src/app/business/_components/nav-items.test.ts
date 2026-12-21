import type { NavGroup } from "@/components/layout/types";

import { getBusinessNav } from "./nav-items";

const SHOP = "665f1c2a9b1e8a00aaaaaaaa";

/** label → href ("soon" for planned items). */
function flatten(groups: NavGroup[]): Record<string, string> {
  return Object.fromEntries(
    groups.flatMap((group) =>
      group.items.map((item) => [item.label, item.status === "available" ? item.href : "soon"]),
    ),
  );
}

const EMPLOYEE = [
  "shop.view",
  "catalog.view",
  "inventory.view",
  "bill.create",
  "bill.view_own",
  "customer.view",
  "khata.view",
];
const OWNER = [
  ...EMPLOYEE,
  "bill.view_all",
  "staff.view",
  "staff.manage",
  "report.view",
  "order.view",
];

describe("getBusinessNav", () => {
  it("offers only the shop list without an active shop", () => {
    const { groups, bottom } = getBusinessNav(null, undefined);
    expect(flatten(groups)).toEqual({ "Your shops": "/business" });
    expect(bottom.map((item) => item.label)).toEqual(["Shops"]);
  });

  it("gives an owner every section, with Employees and Shop settings as links", () => {
    const nav = flatten(getBusinessNav(SHOP, { permissions: OWNER }).groups);
    expect(nav).toMatchObject({
      Dashboard: `/business/${SHOP}`,
      Employees: `/business/${SHOP}/employees`,
      "Shop settings": `/business/${SHOP}/settings`,
      Reports: "soon",
      Orders: "soon",
    });
  });

  it("hides what an employee's permissions don't cover", () => {
    const { groups, bottom } = getBusinessNav(SHOP, { permissions: EMPLOYEE });
    const nav = flatten(groups);
    expect(nav).not.toHaveProperty("Employees");
    expect(nav).not.toHaveProperty("Reports");
    expect(nav).not.toHaveProperty("Orders");
    expect(groups.map((group) => group.label)).not.toContain("Online");
    expect(nav).toMatchObject({
      "Shop settings": `/business/${SHOP}/settings`,
      "New bill": "soon",
    });
    expect(bottom.map((item) => item.label)).toEqual(["Dashboard", "Bills", "New bill", "Khata"]);
  });

  it("drops empty groups for a member with no permissions", () => {
    const { groups, bottom } = getBusinessNav(SHOP, { permissions: [] });
    expect(groups).toHaveLength(1);
    expect(bottom.map((item) => item.label)).toEqual(["Dashboard"]);
  });
});
