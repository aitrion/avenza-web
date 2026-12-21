import { amountInWords, numberInWords } from "./amount-in-words";

describe("numberInWords (Indian numbering)", () => {
  it.each([
    [0, "Zero"],
    [7, "Seven"],
    [19, "Nineteen"],
    [20, "Twenty"],
    [45, "Forty-Five"],
    [100, "One Hundred"],
    [101, "One Hundred One"],
    [999, "Nine Hundred Ninety-Nine"],
    [1000, "One Thousand"],
    [10_001, "Ten Thousand One"],
    [99_999, "Ninety-Nine Thousand Nine Hundred Ninety-Nine"],
    [1_00_000, "One Lakh"],
    [1_25_000, "One Lakh Twenty-Five Thousand"],
    [10_00_000, "Ten Lakh"],
    [99_99_999, "Ninety-Nine Lakh Ninety-Nine Thousand Nine Hundred Ninety-Nine"],
    [1_00_00_000, "One Crore"],
    [1_00_00_001, "One Crore One"],
    [12_34_56_789, "Twelve Crore Thirty-Four Lakh Fifty-Six Thousand Seven Hundred Eighty-Nine"],
    [1000_00_00_000, "One Thousand Crore"],
  ])("%i → %s", (value, words) => {
    expect(numberInWords(value)).toBe(words);
  });
});

describe("amountInWords", () => {
  it("writes whole rupees", () => {
    expect(amountInWords(42_000)).toBe("Rupees Four Hundred Twenty Only");
  });

  it("adds paise", () => {
    expect(amountInWords(12_550)).toBe("Rupees One Hundred Twenty-Five and Fifty Paise Only");
    expect(amountInWords(1_00_00_001)).toBe("Rupees One Lakh and One Paise Only");
  });

  it("handles zero and paise-only amounts", () => {
    expect(amountInWords(0)).toBe("Rupees Zero Only");
    expect(amountInWords(5)).toBe("Five Paise Only");
  });

  it("handles crores", () => {
    expect(amountInWords(1_00_00_000_00)).toBe("Rupees One Crore Only");
  });

  it("marks negative amounts", () => {
    expect(amountInWords(-100)).toBe("Minus Rupees One Only");
  });

  it("rejects non-integer paise", () => {
    expect(() => amountInWords(10.5)).toThrow(RangeError);
  });
});
