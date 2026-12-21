import { extendedValidTo } from "./shop-detail";

describe("extendedValidTo", () => {
  it("adds to the current end date while the shop is still valid", () => {
    expect(extendedValidTo("2027-01-10", 30, "2026-12-21")).toBe("2027-02-09");
  });

  it("starts from today when the validity has already ended", () => {
    expect(extendedValidTo("2026-11-30", 90, "2026-12-21")).toBe("2027-03-21");
  });
});
