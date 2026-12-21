import { buildUpiLink, UPI_ID_PATTERN } from "./upi";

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

  it("builds an encoded upi://pay link", () => {
    expect(buildUpiLink({ upiId: "sharma@okaxis", name: "Sharma & Sons" })).toBe(
      "upi://pay?pa=sharma%40okaxis&pn=Sharma%20%26%20Sons&cu=INR",
    );
    expect(buildUpiLink({ upiId: "sharma@okaxis", amountPaise: 12550, note: "ORD-000042" })).toBe(
      "upi://pay?pa=sharma%40okaxis&am=125.50&cu=INR&tn=ORD-000042",
    );
  });
});
