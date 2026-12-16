import { ApiError, fallbackCodeForStatus, getFieldErrors, isApiError } from "./errors";

describe("ApiError", () => {
  it("exposes only well-formed field errors", () => {
    const error = new ApiError({
      status: 400,
      code: "validation_failed",
      message: "Invalid",
      details: [
        { field: "name", rule: "required", message: "Name is required." },
        { unexpected: true },
      ],
    });

    expect(error.fieldErrors).toEqual([
      { field: "name", rule: "required", message: "Name is required." },
    ]);
    expect(isApiError(error)).toBe(true);
    expect(error).toBeInstanceOf(Error);
  });

  it("has no field errors when details is not a list", () => {
    const error = new ApiError({
      status: 409,
      code: "conflict",
      message: "x",
      details: { field: "sku" },
    });
    expect(error.fieldErrors).toEqual([]);
  });
});

describe("getFieldErrors", () => {
  it("maps backend field paths to messages, keeping the first per field", () => {
    const error = new ApiError({
      status: 400,
      code: "validation_failed",
      message: "Invalid",
      details: [
        { field: "address.pinCode", rule: "len", message: "Must be exactly 6 characters." },
        { field: "address.pinCode", rule: "numeric", message: "Digits only." },
      ],
    });

    expect(getFieldErrors(error)).toEqual({ "address.pinCode": "Must be exactly 6 characters." });
  });

  it("returns an empty map for anything that is not an ApiError", () => {
    expect(getFieldErrors(new Error("boom"))).toEqual({});
  });
});

describe("fallbackCodeForStatus", () => {
  it.each([
    [400, "bad_request"],
    [401, "unauthorized"],
    [403, "forbidden"],
    [404, "not_found"],
    [409, "conflict"],
    [429, "rate_limited"],
    [418, "bad_request"],
    [500, "service_unavailable"],
    [502, "service_unavailable"],
  ])("maps %i to %s", (status, code) => {
    expect(fallbackCodeForStatus(status)).toBe(code);
  });
});
