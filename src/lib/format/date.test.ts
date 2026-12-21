import {
  addDaysToIsoDate,
  dateRangeForPreset,
  daysBetween,
  firstName,
  formatIsoDate,
  formatIsoDateWith,
  formatIsoMonth,
  formatLongDate,
  formatRelativeTime,
  formatToday,
  greeting,
  isIsoDate,
  lastMonthRange,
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

describe("dateRangeForPreset", () => {
  // Monday 21 December 2026, 10:00 in India.
  const now = new Date("2026-12-21T04:30:00Z");

  it("covers today and yesterday", () => {
    expect(dateRangeForPreset("today", undefined, now)).toEqual({
      from: "2026-12-21",
      to: "2026-12-21",
    });
    expect(dateRangeForPreset("yesterday", undefined, now)).toEqual({
      from: "2026-12-20",
      to: "2026-12-20",
    });
  });

  it("starts weeks on Monday", () => {
    expect(dateRangeForPreset("week", undefined, now)).toEqual({
      from: "2026-12-21",
      to: "2026-12-21",
    });
    const sunday = new Date("2026-12-27T04:30:00Z");
    expect(dateRangeForPreset("week", undefined, sunday)).toEqual({
      from: "2026-12-21",
      to: "2026-12-27",
    });
  });

  it("starts the month on the 1st", () => {
    expect(dateRangeForPreset("month", undefined, now)).toEqual({
      from: "2026-12-01",
      to: "2026-12-21",
    });
  });

  it("passes custom dates through and leaves 'all' open", () => {
    expect(dateRangeForPreset("custom", { from: "2026-11-01", to: "2026-11-30" }, now)).toEqual({
      from: "2026-11-01",
      to: "2026-11-30",
    });
    expect(dateRangeForPreset("all", undefined, now)).toEqual({ from: "", to: "" });
  });

  it("uses the Indian calendar date late at night UTC", () => {
    // 20 Dec 2026 20:00 UTC is 21 Dec 01:30 in India.
    expect(dateRangeForPreset("today", undefined, new Date("2026-12-20T20:00:00Z")).from).toBe(
      "2026-12-21",
    );
  });
});

describe("report date helpers", () => {
  it("gives last month in the Indian calendar, across a year boundary", () => {
    expect(lastMonthRange(new Date("2026-12-21T06:00:00Z"))).toEqual({
      from: "2026-11-01",
      to: "2026-11-30",
    });
    // 31 Dec 20:00 UTC is already 1 Jan in India.
    expect(lastMonthRange(new Date("2026-12-31T20:00:00Z"))).toEqual({
      from: "2026-12-01",
      to: "2026-12-31",
    });
    expect(lastMonthRange(new Date("2028-03-10T06:00:00Z"))).toEqual({
      from: "2028-02-01",
      to: "2028-02-29",
    });
  });

  it("accepts only real YYYY-MM-DD dates", () => {
    expect(isIsoDate("2026-12-21")).toBe(true);
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("21-12-2026")).toBe(false);
    expect(isIsoDate("")).toBe(false);
  });

  it("formats months and custom date parts without a timezone shift", () => {
    expect(formatIsoMonth("2026-12")).toBe("Dec 2026");
    expect(formatIsoMonth("2026-12", { long: true })).toBe("December 2026");
    expect(formatIsoMonth("nope")).toBe("nope");
    expect(
      formatIsoDateWith("2026-12-21", { weekday: "short", day: "numeric", month: "short" }),
    ).toBe("Mon, 21 Dec");
  });
});
