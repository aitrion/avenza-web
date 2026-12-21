import { ScanBarcode } from "lucide-react";
import type { Route } from "next";

import { isNavItemActive, type AvailableNavItem } from "./types";

describe("isNavItemActive", () => {
  const bills: AvailableNavItem = {
    status: "available",
    label: "Bills",
    icon: ScanBarcode,
    href: "/business/s/bills" as Route,
    matchPrefix: true,
    exclude: ["/business/s/bills/new"],
  };

  it("matches child routes but not excluded ones", () => {
    expect(isNavItemActive(bills, "/business/s/bills")).toBe(true);
    expect(isNavItemActive(bills, "/business/s/bills/665f1c2a9b1e8a00bbbbbbbb")).toBe(true);
    expect(isNavItemActive(bills, "/business/s/bills/new")).toBe(false);
    expect(isNavItemActive(bills, "/business/s/billsx")).toBe(false);
  });
});
