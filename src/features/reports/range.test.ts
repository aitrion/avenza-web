import { MAX_RANGE_DAYS, reportRange, validateRange } from "./range";

// 21 Dec 2026 20:00 UTC is Tuesday 22 Dec 01:30 in India.
const LATE_EVENING_UTC = new Date("2026-12-21T20:00:00Z");

describe("report range presets (Asia/Kolkata)", () => {
  it("computes every preset in the Indian calendar, not UTC", () => {
    expect(reportRange("today", undefined, LATE_EVENING_UTC)).toEqual({
      from: "2026-12-22",
      to: "2026-12-22",
    });
    expect(reportRange("yesterday", undefined, LATE_EVENING_UTC)).toEqual({
      from: "2026-12-21",
      to: "2026-12-21",
    });
    expect(reportRange("week", undefined, LATE_EVENING_UTC)).toEqual({
      from: "2026-12-21",
      to: "2026-12-22",
    });
    expect(reportRange("month", undefined, LATE_EVENING_UTC)).toEqual({
      from: "2026-12-01",
      to: "2026-12-22",
    });
    expect(reportRange("last-month", undefined, LATE_EVENING_UTC)).toEqual({
      from: "2026-11-01",
      to: "2026-11-30",
    });
  });

  it("starts the week on Monday (a Sunday belongs to the week before)", () => {
    expect(reportRange("week", undefined, new Date("2026-12-27T06:00:00Z"))).toEqual({
      from: "2026-12-21",
      to: "2026-12-27",
    });
  });

  it("passes a custom range through", () => {
    expect(reportRange("custom", { from: "2026-01-01", to: "2026-03-31" })).toEqual({
      from: "2026-01-01",
      to: "2026-03-31",
    });
  });
});

describe("validateRange", () => {
  it("accepts a valid range, including exactly 366 days", () => {
    expect(validateRange({ from: "2026-12-01", to: "2026-12-21" })).toBeNull();
    expect(validateRange({ from: "2026-12-21", to: "2026-12-21" })).toBeNull();
    expect(validateRange({ from: "2027-01-01", to: "2027-12-31" })).toBeNull();
    expect(MAX_RANGE_DAYS).toBe(366);
    expect(validateRange({ from: "2028-01-01", to: "2028-12-31" })).toBeNull(); // leap year, 366 days
  });

  it("rejects missing or impossible dates", () => {
    expect(validateRange({ from: "", to: "2026-12-21" })).toEqual({ from: "Pick a start date." });
    expect(validateRange({ from: "2026-02-30", to: "" })).toEqual({
      from: "Pick a start date.",
      to: "Pick an end date.",
    });
  });

  it("rejects from after to", () => {
    expect(validateRange({ from: "2026-12-21", to: "2026-12-01" })).toEqual({
      to: "The end date must be on or after the start date.",
    });
  });

  it("rejects a range over 366 days", () => {
    expect(validateRange({ from: "2026-01-01", to: "2027-01-02" })).toEqual({
      to: "Pick a range of at most 366 days.",
    });
  });
});
