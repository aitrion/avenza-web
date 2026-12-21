import {
  e164PhoneSchema,
  isoDateSchema,
  objectIdSchema,
  optionalEmailInputSchema,
  optionalGstinInputSchema,
  optionalPhoneInputSchema,
  paiseSchema,
  phoneInputSchema,
  pinCodeSchema,
} from "./common";

describe("pinCodeSchema", () => {
  it.each(["110001", " 560034 "])("accepts %j", (value) => {
    expect(pinCodeSchema.safeParse(value).success).toBe(true);
  });

  it.each(["011001", "11001", "1100011", "11000a", ""])("rejects %j", (value) => {
    expect(pinCodeSchema.safeParse(value).success).toBe(false);
  });

  it("trims surrounding whitespace", () => {
    expect(pinCodeSchema.parse(" 110001 ")).toBe("110001");
  });
});

describe("objectIdSchema", () => {
  it("accepts 24 hex characters", () => {
    expect(objectIdSchema.safeParse("6762a1f0c2a4b5e8d9f01234").success).toBe(true);
  });

  it.each(["6762a1f0c2a4b5e8d9f0123", "6762a1f0c2a4b5e8d9f0123z", "shop-1"])(
    "rejects %j",
    (value) => {
      expect(objectIdSchema.safeParse(value).success).toBe(false);
    },
  );
});

describe("e164PhoneSchema", () => {
  it("accepts an E.164 number", () => {
    expect(e164PhoneSchema.safeParse("+919876543210").success).toBe(true);
  });

  it.each(["9876543210", "+0919876543210", "+91 98765 43210"])("rejects %j", (value) => {
    expect(e164PhoneSchema.safeParse(value).success).toBe(false);
  });
});

describe("paiseSchema", () => {
  it("accepts integers and rejects fractions", () => {
    expect(paiseSchema.safeParse(4999).success).toBe(true);
    expect(paiseSchema.safeParse(49.99).success).toBe(false);
  });
});

describe("GSTIN and optional inputs", () => {
  it.each(["27ABCDE1234F1Z5", " 29abcde1234f1z5 "])("accepts GSTIN %j (upper-cased)", (value) => {
    const parsed = optionalGstinInputSchema.safeParse(value);
    expect(parsed.success).toBe(true);
    expect(parsed.data).toMatch(/^[0-9A-Z]{15}$/);
  });

  it.each(["27ABCDE1234F1X5", "27ABCDE1234F0Z5", "ABCDE1234F1Z5", "27ABCDE1234F1Z"])(
    "rejects GSTIN %j",
    (value) => {
      expect(optionalGstinInputSchema.safeParse(value).success).toBe(false);
    },
  );

  it("allows an empty optional GSTIN, phone and email", () => {
    expect(optionalGstinInputSchema.parse("")).toBe("");
    expect(optionalPhoneInputSchema.parse(" ")).toBe("");
    expect(optionalEmailInputSchema.parse("")).toBe("");
  });

  it("normalises phone input", () => {
    expect(phoneInputSchema.parse("98765 43210")).toBe("9876543210");
    expect(phoneInputSchema.safeParse("12345").success).toBe(false);
  });

  it("checks calendar dates", () => {
    expect(isoDateSchema.safeParse("2026-12-21").success).toBe(true);
    expect(isoDateSchema.safeParse("2026-13-01").success).toBe(false);
  });
});
