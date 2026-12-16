import { ApiError } from "@/lib/api";

import { MAX_QUERY_RETRIES, makeQueryClient, shouldRetryQuery } from "./query-client";

const apiError = (status: number, code: string) => new ApiError({ status, code, message: "x" });

describe("shouldRetryQuery", () => {
  it.each([
    ["network_error", apiError(0, "network_error")],
    ["timeout", apiError(0, "timeout")],
    ["rate limit", apiError(429, "rate_limited")],
    ["server error", apiError(503, "service_unavailable")],
  ])("retries a %s", (_label, error) => {
    expect(shouldRetryQuery(0, error)).toBe(true);
  });

  it.each([
    ["validation", apiError(400, "validation_failed")],
    ["unauthorized", apiError(401, "unauthorized")],
    ["forbidden", apiError(403, "forbidden")],
    ["not found", apiError(404, "not_found")],
    ["schema mismatch", apiError(200, "invalid_response")],
  ])("does not retry %s", (_label, error) => {
    expect(shouldRetryQuery(0, error)).toBe(false);
  });

  it("does not retry non-API errors (bugs)", () => {
    expect(shouldRetryQuery(0, new TypeError("x is undefined"))).toBe(false);
  });

  it(`stops after ${MAX_QUERY_RETRIES} retries`, () => {
    expect(shouldRetryQuery(MAX_QUERY_RETRIES, apiError(0, "network_error"))).toBe(false);
  });
});

describe("makeQueryClient", () => {
  it("never retries mutations automatically", () => {
    expect(makeQueryClient().getDefaultOptions().mutations?.retry).toBe(false);
  });
});
