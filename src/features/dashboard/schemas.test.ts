import { makeMyDashboard, makeShopDashboard } from "@/test/report-fixtures";

import { myDashboardSchema, percentChange, shopDashboardSchema } from "./schemas";

describe("dashboard schemas (M5 contract)", () => {
  it("parses the owner dashboard fixture unchanged", () => {
    const fixture = makeShopDashboard();
    expect(shopDashboardSchema.parse(fixture)).toEqual(fixture);
  });

  it("parses M6 orders when they arrive", () => {
    const parsed = shopDashboardSchema.parse(
      makeShopDashboard({
        orders: { placed: 2, accepted: 1, preparing: 0, ready: 1 },
        recentOrders: [
          {
            id: "665f1c2a9b1e8a0099999999",
            orderNumber: "ORD-000012",
            customerName: "Asha Verma",
            status: "placed",
            grandTotalPaise: 52000,
            createdAt: "2026-12-21T05:00:00Z",
          },
        ],
      }),
    );
    expect(parsed.recentOrders[0]?.orderNumber).toBe("ORD-000012");
  });

  it("tolerates a top customer without a phone or shop customer id", () => {
    const fixture = makeShopDashboard();
    const parsed = shopDashboardSchema.parse({
      ...fixture,
      topCustomers: [{ name: "Walk-in", billCount: 1, salesPaise: 100 }],
    });
    expect(parsed.topCustomers[0]).toMatchObject({ shopCustomerId: null, phone: null });
  });

  it("rejects a dashboard missing a contract field or with fractional paise", () => {
    const { lastMonthToDate: _drop, ...missing } = makeShopDashboard();
    expect(shopDashboardSchema.safeParse(missing).success).toBe(false);
    const fractional = makeShopDashboard({
      today: { salesPaise: 1.5, billCount: 1, collectedPaise: 0 },
    });
    expect(shopDashboardSchema.safeParse(fractional).success).toBe(false);
  });

  it("parses the employee dashboard fixture", () => {
    const fixture = makeMyDashboard();
    expect(myDashboardSchema.parse(fixture)).toEqual(fixture);
    expect(fixture.daily).toHaveLength(14);
  });

  it("computes a display-only percentage change", () => {
    expect(percentChange(1320000, 1200000)).toBe(10);
    expect(percentChange(50, 100)).toBe(-50);
    expect(percentChange(100, 0)).toBeNull();
  });
});
