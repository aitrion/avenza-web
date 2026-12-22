import { buildUpiLink, upiAmount, UPI_ID_PATTERN } from "./upi";

describe("UPI", () => {
  it.each(["sharma.store@okaxis", "98765-43210@ybl", "ab@paytm"])("accepts %s", (id) => {
    expect(UPI_ID_PATTERN.test(id)).toBe(true);
  });

  it.each(["sharma", "a@okaxis", "name@ok1", "name@@okaxis", "na me@okaxis"])(
    "rejects %s",
    (id) => {
      expect(UPI_ID_PATTERN.test(id)).toBe(false);
    },
  );

  it("builds an encoded upi://pay link with a literal @ in the payee", () => {
    expect(buildUpiLink({ upiId: "sharma@okaxis", name: "Sharma & Sons" })).toBe(
      "upi://pay?pa=sharma@okaxis&pn=Sharma%20%26%20Sons&cu=INR",
    );
    expect(buildUpiLink({ upiId: "sharma@okaxis", amountPaise: 12550, note: "ORD-000042" })).toBe(
      "upi://pay?pa=sharma@okaxis&am=125.50&cu=INR&tn=ORD-000042",
    );
  });

  it("leaves out the note before an order exists (checkout) and adds it after", () => {
    const checkout = buildUpiLink({ upiId: "shop@ybl", name: "Shop", amountPaise: 5900 });
    expect(checkout).toBe("upi://pay?pa=shop@ybl&pn=Shop&am=59.00&cu=INR");
    expect(checkout).not.toContain("tn=");
    expect(buildUpiLink({ upiId: "shop@ybl", amountPaise: 5900, note: "ORD-000042" })).toContain(
      "&tn=ORD-000042",
    );
  });

  it("formats paise as rupees without floating point", () => {
    expect(upiAmount(5)).toBe("0.05");
    expect(upiAmount(100)).toBe("1.00");
    expect(upiAmount(123456789)).toBe("1234567.89");
  });
});
