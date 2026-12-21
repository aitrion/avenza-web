import {
  addDaysToIsoDate,
  daysBetween,
  firstName,
  formatIsoDate,
  formatLongDate,
  formatRelativeTime,
  formatToday,
  greeting,
  todayIsoDate,
} from "./date";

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

describe("calendar dates", () => {
  it("gives today's date in India", () => {
    // 20:00 UTC on 21 Dec is already 22 Dec in India.
    expect(todayIsoDate(new Date("2026-12-21T20:00:00Z"))).toBe("2026-12-22");
    expect(todayIsoDate(new Date("2026-12-21T10:00:00Z"))).toBe("2026-12-21");
  });

  it("adds days across months and years", () => {
    expect(addDaysToIsoDate("2026-12-21", 30)).toBe("2027-01-20");
    expect(addDaysToIsoDate("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDaysToIsoDate("not-a-date", 3)).toBe("not-a-date");
  });

  it("counts days between dates", () => {
    expect(daysBetween("2026-12-21", "2027-01-20")).toBe(30);
    expect(daysBetween("2026-12-21", "2026-12-20")).toBe(-1);
    expect(daysBetween("2026-12-21", "bad")).toBeNull();
  });

  it("formats a calendar date without shifting it", () => {
    expect(formatIsoDate("2026-12-21")).toBe("21 Dec 2026");
    expect(formatIsoDate("")).toBe("");
  });

  it("formats relative times", () => {
    const now = new Date("2026-12-21T10:00:00Z");
    expect(formatRelativeTime("2026-12-21T09:59:30Z", now)).toBe("just now");
    expect(formatRelativeTime("2026-12-21T09:15:00Z", now)).toBe("45 min ago");
    expect(formatRelativeTime("2026-12-21T07:00:00Z", now)).toBe("3 h ago");
    expect(formatRelativeTime("2026-12-19T10:00:00Z", now)).toBe("2 days ago");
  });
});
