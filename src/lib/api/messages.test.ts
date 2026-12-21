import { ApiError } from "./errors";
import { describeApiError, isShopAccessError } from "./messages";

describe("describeApiError", () => {
  it("prefers overrides, then defaults, then the server message", () => {
    const taken = new ApiError({
      status: 409,
      code: "email_taken",
      message: "dup",
      requestId: "r",
    });
    expect(describeApiError(taken, { email_taken: "Already on the team." })).toEqual({
      code: "email_taken",
      message: "Already on the team.",
      requestId: "r",
    });
    expect(describeApiError(taken).message).toBe("That email is already used.");
    const custom = new ApiError({ status: 400, code: "weird_code", message: "Server says no." });
    expect(describeApiError(custom).message).toBe("Server says no.");
  });

  it("explains validation failures with field errors", () => {
    const error = new ApiError({
      status: 400,
      code: "validation_failed",
      message: "Invalid.",
      details: [{ field: "name", rule: "required", message: "Required." }],
    });
    expect(describeApiError(error).message).toBe(
      "Some details need fixing. Check the highlighted fields.",
    );
  });

  it("handles non-API errors and rate limits", () => {
    expect(describeApiError(new Error("x")).code).toBe("unknown");
    const limited = new ApiError({
      status: 429,
      code: "rate_limited",
      message: "",
      retryAfterSeconds: 12,
    });
    expect(describeApiError(limited).message).toContain("12 seconds");
  });

  it("recognises shop access errors", () => {
    expect(
      isShopAccessError(new ApiError({ status: 403, code: "shop_expired", message: "" })),
    ).toBe(true);
    expect(isShopAccessError(new ApiError({ status: 403, code: "forbidden", message: "" }))).toBe(
      false,
    );
  });
});
