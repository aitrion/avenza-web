import { formatPaise } from "./money";

describe("formatPaise", () => {
  it.each([
    [4999, "₹49.99"],
    [0, "₹0.00"],
    [100, "₹1.00"],
    [12345678, "₹1,23,456.78"],
    [-2500, "-₹25.00"],
  ])("formats %i paise as %s", (paise, expected) => {
    expect(formatPaise(paise)).toBe(expected);
  });

  it("rejects non-integer amounts", () => {
    expect(() => formatPaise(49.99)).toThrow(RangeError);
  });
});
