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

  it("gives an owner every section, with the built ones as links", () => {
    const nav = flatten(getBusinessNav(SHOP, { permissions: OWNER }).groups);
    expect(nav).toMatchObject({
      Dashboard: `/business/${SHOP}`,
      Products: `/business/${SHOP}/products`,
      Inventory: `/business/${SHOP}/inventory`,
      Employees: `/business/${SHOP}/employees`,
      "Shop settings": `/business/${SHOP}/settings`,
      Reports: `/business/${SHOP}/reports`,
      Orders: `/business/${SHOP}/orders`,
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
      Products: `/business/${SHOP}/products`,
      Inventory: `/business/${SHOP}/inventory`,
      "New bill": `/business/${SHOP}/bills/new`,
      Bills: `/business/${SHOP}/bills`,
      Customers: `/business/${SHOP}/customers`,
      Khata: `/business/${SHOP}/khata`,
    });
    expect(bottom.map((item) => item.label)).toEqual(["Dashboard", "Bills", "New bill", "Khata"]);
  });

  it("shows online orders to an employee given order.view", () => {
    const nav = flatten(getBusinessNav(SHOP, { permissions: [...EMPLOYEE, "order.view"] }).groups);
    expect(nav).toHaveProperty("Orders", `/business/${SHOP}/orders`);
  });

  it("shows the selling items only with their permissions", () => {
    const nav = flatten(getBusinessNav(SHOP, { permissions: ["bill.view_own"] }).groups);
    expect(nav).toHaveProperty("Bills", `/business/${SHOP}/bills`);
    expect(nav).not.toHaveProperty("New bill");
    expect(nav).not.toHaveProperty("Customers");
    expect(nav).not.toHaveProperty("Khata");
  });

  it("shows Products and Inventory only with catalog.view and inventory.view", () => {
    const nav = flatten(getBusinessNav(SHOP, { permissions: ["inventory.view"] }).groups);
    expect(nav).not.toHaveProperty("Products");
    expect(nav).toHaveProperty("Inventory", `/business/${SHOP}/inventory`);
  });

  it("shows Reports as a link only with report.view", () => {
    expect(flatten(getBusinessNav(SHOP, { permissions: ["report.view"] }).groups)).toHaveProperty(
      "Reports",
      `/business/${SHOP}/reports`,
    );
    expect(
      flatten(getBusinessNav(SHOP, { permissions: [...EMPLOYEE, "staff.view"] }).groups),
    ).not.toHaveProperty("Reports");
  });

  it("drops empty groups for a member with no permissions", () => {
    const { groups, bottom } = getBusinessNav(SHOP, { permissions: [] });
    expect(groups).toHaveLength(1);
    expect(bottom.map((item) => item.label)).toEqual(["Dashboard"]);
  });
});
