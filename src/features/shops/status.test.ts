import { getShopLifecycle, lifecycleLabel } from "./status";

const TODAY = "2026-12-21";
const base = {
  status: "active" as const,
  isExpired: false,
  validFrom: "2026-01-01",
  validTo: "2027-12-31",
};

describe("getShopLifecycle", () => {
  it("lets the server's suspended and expired flags win", () => {
    expect(getShopLifecycle({ ...base, status: "suspended", isExpired: true }, TODAY)).toEqual({
      kind: "suspended",
    });
    expect(getShopLifecycle({ ...base, isExpired: true }, TODAY)).toEqual({ kind: "expired" });
  });

  it("flags shops expiring within 30 days", () => {
    const soon = getShopLifecycle({ ...base, validTo: "2027-01-05" }, TODAY);
    expect(soon).toEqual({ kind: "expiring", daysLeft: 15 });
    expect(lifecycleLabel(soon)).toBe("Expires in 15 days");
    expect(lifecycleLabel(getShopLifecycle({ ...base, validTo: TODAY }, TODAY))).toBe(
      "Expires today",
    );
    expect(getShopLifecycle({ ...base, validTo: "2027-01-21" }, TODAY)).toEqual({ kind: "active" });
  });

  it("flags shops whose validity has not started", () => {
    expect(lifecycleLabel(getShopLifecycle({ ...base, validFrom: "2026-12-22" }, TODAY))).toBe(
      "Starts in 1 day",
    );
  });
});
