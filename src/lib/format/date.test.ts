import { firstName, formatLongDate, formatToday, greeting } from "./date";

describe("date formatting (Asia/Kolkata)", () => {
  it("formats an RFC 3339 timestamp as a long Indian date", () => {
    expect(formatLongDate("2026-12-16T20:00:00Z")).toBe("17 December 2026");
  });

  it("returns an empty string for an invalid date", () => {
    expect(formatLongDate("not a date")).toBe("");
  });

  it("formats today with the weekday", () => {
    expect(formatToday(new Date("2026-12-16T06:00:00Z"))).toBe("Wednesday, 16 December");
  });

  it.each([
    ["2026-12-16T02:00:00Z", "Good morning"],
    ["2026-12-16T08:00:00Z", "Good afternoon"],
    ["2026-12-16T13:00:00Z", "Good evening"],
  ])("greets by Indian time at %s", (iso, expected) => {
    expect(greeting(new Date(iso))).toBe(expected);
  });

  it("takes the first word of a name", () => {
    expect(firstName("  Asha  Rao ")).toBe("Asha");
    expect(firstName("")).toBe("");
  });
});
