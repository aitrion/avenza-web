import { formatPaise, paiseToRupeesInput, rupeesToPaise } from "./money";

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

describe("rupeesToPaise", () => {
  it.each([
    ["120", 12000],
    ["120.5", 12050],
    ["120.50", 12050],
    ["0.05", 5],
    ["  1,250.75 ", 125075],
    ["12.", 1200],
    ["0", 0],
  ])("converts %s rupees to %i paise without floats", (input, expected) => {
    expect(rupeesToPaise(input)).toBe(expected);
  });

  it("is exact where float maths is not (0.29 × 100 = 28.999…)", () => {
    expect(rupeesToPaise("0.29")).toBe(29);
    expect(rupeesToPaise("1.15")).toBe(115);
  });

  it.each(["", "abc", "-5", "1.234", "1e3", "12.3.4", "₹10"])("rejects %j", (input) => {
    expect(rupeesToPaise(input)).toBeNull();
  });
});

describe("paiseToRupeesInput", () => {
  it.each([
    [12050, "120.50"],
    [12000, "120"],
    [5, "0.05"],
    [0, "0"],
  ])("formats %i paise as %s", (paise, expected) => {
    expect(paiseToRupeesInput(paise)).toBe(expected);
  });
});
