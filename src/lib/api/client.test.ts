import { z } from "zod";

import { jsonResponse } from "@/test/render";

import { configureAuth, resetAuthBridge } from "./auth-bridge";
import {
  apiRequest,
  apiRequestBlob,
  apiRequestFile,
  apiRequestPage,
  apiRequestPageWithSummary,
  apiRequestWithMeta,
  buildUrl,
  filenameFromContentDisposition,
  parseRetryAfter,
} from "./client";
import { ApiError } from "./errors";
import { createRequestId } from "./request-id";

const itemSchema = z.object({ id: z.string(), name: z.string() });

function mockFetch(...responses: Array<Response | Error>) {
  const fetchMock = vi.fn<typeof fetch>();
  for (const response of responses) {
    if (response instanceof Error) fetchMock.mockRejectedValueOnce(response);
    else fetchMock.mockResolvedValueOnce(response);
  }
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function sentHeaders(fetchMock: ReturnType<typeof mockFetch>, call = 0): Headers {
  const init = fetchMock.mock.calls[call]?.[1];
  return new Headers(init?.headers);
}

async function rejectionOf(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("Expected the promise to reject");
}

afterEach(() => {
  resetAuthBridge();
});

describe("buildUrl", () => {
  it("prefixes the API base path and drops empty query values", () => {
    expect(
      buildUrl("/marketplace/shops", { pinCode: "110001", page: 2, q: undefined, x: null }),
    ).toBe("/api/v1/marketplace/shops?pinCode=110001&page=2");
  });

  it("rejects relative paths", () => {
    expect(() => buildUrl("health")).toThrow(TypeError);
  });
});

describe("apiRequest", () => {
  it("parses the data envelope and ignores unknown fields", async () => {
    const fetchMock = mockFetch(
      jsonResponse(
        { data: { id: "1", name: "Rice", addedLater: true } },
        { headers: { "X-Request-ID": "server-id" } },
      ),
    );

    const response = await apiRequest("/items/1", itemSchema);

    expect(response).toEqual({
      data: { id: "1", name: "Rice" },
      status: 200,
      requestId: "server-id",
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/items/1",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("sends a request ID, JSON headers and the idempotency key", async () => {
    const fetchMock = mockFetch(jsonResponse({ data: { id: "1", name: "Rice" } }, { status: 201 }));

    await apiRequest("/items", itemSchema, {
      method: "POST",
      body: { name: "Rice" },
      idempotencyKey: "4b0d7f9e-0a51-4c55-9a39-1f2d1c1c0b11",
    });

    const headers = sentHeaders(fetchMock);
    expect(headers.get("X-Request-ID")).toMatch(/^[0-9a-f-]{36}$/);
    expect(headers.get("Content-Type")).toBe("application/json");
    expect(headers.get("Accept")).toBe("application/json");
    expect(headers.get("Idempotency-Key")).toBe("4b0d7f9e-0a51-4c55-9a39-1f2d1c1c0b11");
    expect(headers.has("Authorization")).toBe(false);
    expect(fetchMock.mock.calls[0]?.[1]?.body).toBe(JSON.stringify({ name: "Rice" }));
  });

  it("adds the bearer token when the auth bridge provides one", async () => {
    configureAuth({ getAccessToken: () => "access-token" });
    const fetchMock = mockFetch(jsonResponse({ data: { id: "1", name: "Rice" } }));

    await apiRequest("/items/1", itemSchema);

    expect(sentHeaders(fetchMock).get("Authorization")).toBe("Bearer access-token");
  });

  it("turns the backend error envelope into an ApiError", async () => {
    mockFetch(
      jsonResponse(
        {
          error: {
            code: "validation_failed",
            message: "One or more fields are invalid.",
            details: [
              { field: "address.pinCode", rule: "len", message: "Must be exactly 6 characters." },
            ],
            requestId: "req-123",
          },
        },
        { status: 400 },
      ),
    );

    const error = await rejectionOf(apiRequest("/items", itemSchema, { method: "POST", body: {} }));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 400,
      code: "validation_failed",
      message: "One or more fields are invalid.",
      requestId: "req-123",
    });
    expect((error as ApiError).fieldErrors).toEqual([
      { field: "address.pinCode", rule: "len", message: "Must be exactly 6 characters." },
    ]);
  });

  it("keeps unknown domain error codes", async () => {
    mockFetch(
      jsonResponse(
        { error: { code: "insufficient_stock", message: "Not enough stock.", requestId: "r" } },
        { status: 409 },
      ),
    );

    await expect(apiRequest("/items", itemSchema)).rejects.toMatchObject({
      code: "insufficient_stock",
    });
  });

  it("maps a non-JSON 5xx (proxy could not reach the API) to service_unavailable", async () => {
    mockFetch(
      new Response("Internal Server Error", {
        status: 500,
        headers: { "Content-Type": "text/plain" },
      }),
    );

    const error = await rejectionOf(apiRequest("/health", itemSchema));

    expect(error).toMatchObject({ status: 500, code: "service_unavailable" });
    expect((error as ApiError).requestId).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("maps a non-envelope 4xx by status", async () => {
    mockFetch(new Response("Not Found", { status: 404 }));

    await expect(apiRequest("/missing", itemSchema)).rejects.toMatchObject({
      code: "not_found",
      status: 404,
    });
  });

  it("reports a network failure as network_error with status 0", async () => {
    mockFetch(new TypeError("Failed to fetch"));

    await expect(apiRequest("/items", itemSchema)).rejects.toMatchObject({
      code: "network_error",
      status: 0,
    });
  });

  it("reports a schema mismatch as invalid_response", async () => {
    mockFetch(jsonResponse({ data: { id: 1 } }));

    await expect(apiRequest("/items/1", itemSchema)).rejects.toMatchObject({
      code: "invalid_response",
    });
  });

  it("reports a non-JSON success body as invalid_response", async () => {
    mockFetch(new Response("<html></html>", { status: 200 }));

    await expect(apiRequest("/items/1", itemSchema)).rejects.toMatchObject({
      code: "invalid_response",
    });
  });

  it("accepts listed non-2xx statuses as success envelopes", async () => {
    mockFetch(jsonResponse({ data: { id: "1", name: "degraded" } }, { status: 503 }));

    const response = await apiRequest("/health", itemSchema, { acceptStatuses: [503] });

    expect(response.status).toBe(503);
    expect(response.data.name).toBe("degraded");
  });

  it("parses an empty 204 response with the given schema", async () => {
    mockFetch(new Response(null, { status: 204 }));

    const response = await apiRequest("/items/1", z.undefined(), { method: "DELETE" });

    expect(response.data).toBeUndefined();
  });

  it("times out as a timeout error", async () => {
    vi.useFakeTimers();
    try {
      const fetchMock = vi.fn<typeof fetch>(
        (_input, init) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
          }),
      );
      vi.stubGlobal("fetch", fetchMock);

      const pending = rejectionOf(apiRequest("/slow", itemSchema, { timeoutMs: 1_000 }));
      await vi.advanceTimersByTimeAsync(1_000);

      await expect(pending).resolves.toMatchObject({ code: "timeout", status: 0 });
    } finally {
      vi.useRealTimers();
    }
  });

  it("re-throws caller aborts unchanged so queries can cancel", async () => {
    const controller = new AbortController();
    const fetchMock = vi.fn<typeof fetch>(
      (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(new DOMException("The operation was aborted.", "AbortError")),
          );
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const pending = rejectionOf(apiRequest("/slow", itemSchema, { signal: controller.signal }));
    controller.abort();
    const error = await pending;

    expect(error).not.toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ name: "AbortError" });
  });
});

describe("apiRequest on 401", () => {
  const unauthorized = () =>
    jsonResponse(
      { error: { code: "unauthorized", message: "Sign in again.", requestId: "r" } },
      { status: 401 },
    );

  it("does not retry when no refresher is registered (auth is not wired yet)", async () => {
    const fetchMock = mockFetch(unauthorized());

    await expect(apiRequest("/me", itemSchema)).rejects.toMatchObject({ code: "unauthorized" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("refreshes once and retries with the new token", async () => {
    let token = "expired";
    const refresh = vi.fn(async () => {
      token = "fresh";
      return true;
    });
    configureAuth({ getAccessToken: () => token, refresh });
    const fetchMock = mockFetch(unauthorized(), jsonResponse({ data: { id: "1", name: "Me" } }));

    const response = await apiRequest("/me", itemSchema);

    expect(response.data.name).toBe("Me");
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(sentHeaders(fetchMock, 1).get("Authorization")).toBe("Bearer fresh");
  });

  it("shares one in-flight refresh between concurrent 401s", async () => {
    let finishRefresh: (ok: boolean) => void = () => {};
    const refresh = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          finishRefresh = resolve;
        }),
    );
    configureAuth({ getAccessToken: () => "token", refresh });
    mockFetch(
      unauthorized(),
      unauthorized(),
      jsonResponse({ data: { id: "1", name: "A" } }),
      jsonResponse({ data: { id: "2", name: "B" } }),
    );

    const both = Promise.all([apiRequest("/a", itemSchema), apiRequest("/b", itemSchema)]);
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
    // Give the second request time to reach the 401 branch and join the refresh.
    await new Promise((resolve) => setTimeout(resolve, 0));
    finishRefresh(true);
    const [a, b] = await both;

    expect(refresh).toHaveBeenCalledTimes(1);
    expect([a.data.name, b.data.name].sort()).toEqual(["A", "B"]);
  });

  it("retries at most once and surfaces the second 401", async () => {
    const refresh = vi.fn(async () => true);
    configureAuth({ getAccessToken: () => "token", refresh });
    const fetchMock = mockFetch(unauthorized(), unauthorized());

    await expect(apiRequest("/me", itemSchema)).rejects.toMatchObject({ code: "unauthorized" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("surfaces the 401 when the refresh fails", async () => {
    configureAuth({ getAccessToken: () => "token", refresh: async () => false });
    const fetchMock = mockFetch(unauthorized());

    await expect(apiRequest("/me", itemSchema)).rejects.toMatchObject({ code: "unauthorized" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("skips the refresh when asked (auth endpoints)", async () => {
    const refresh = vi.fn(async () => true);
    configureAuth({ getAccessToken: () => null, refresh });
    mockFetch(unauthorized());

    await expect(
      apiRequest("/auth/login", itemSchema, { method: "POST", body: {}, skipAuthRefresh: true }),
    ).rejects.toMatchObject({ code: "unauthorized" });
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe("apiRequestPage", () => {
  it("parses data and pagination meta", async () => {
    mockFetch(
      jsonResponse({
        data: [{ id: "1", name: "Rice" }],
        meta: { page: 1, pageSize: 20, totalItems: 1, totalPages: 1 },
      }),
    );

    const page = await apiRequestPage("/items", itemSchema, { query: { page: 1 } });

    expect(page.data).toEqual([{ id: "1", name: "Rice" }]);
    expect(page.meta.totalItems).toBe(1);
  });
});

describe("createRequestId", () => {
  it("creates UUID v4 values", () => {
    expect(createRequestId()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });

  it("falls back to getRandomValues outside secure contexts", () => {
    const original = globalThis.crypto.randomUUID;
    Object.defineProperty(globalThis.crypto, "randomUUID", {
      value: undefined,
      configurable: true,
    });
    try {
      expect(createRequestId()).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
      );
    } finally {
      Object.defineProperty(globalThis.crypto, "randomUUID", {
        value: original,
        configurable: true,
      });
    }
  });
});

describe("M1 auth additions", () => {
  it("sends X-Client: web on every request", async () => {
    const fetchMock = mockFetch(jsonResponse({ data: { id: "1", name: "Rice" } }));

    await apiRequest("/items/1", itemSchema);

    expect(sentHeaders(fetchMock).get("X-Client")).toBe("web");
  });

  it("treats a 202 with an empty body like 204", async () => {
    mockFetch(new Response("", { status: 202 }));

    const response = await apiRequest("/auth/resend-otp", z.unknown(), { method: "POST" });

    expect(response).toMatchObject({ status: 202, data: undefined });
  });

  it("does not refresh for a domain 401 and refreshes for an expired token", async () => {
    const refresh = vi.fn().mockResolvedValue(true);
    configureAuth({ getAccessToken: () => "token", refresh });
    mockFetch(
      jsonResponse(
        { error: { code: "invalid_credentials", message: "Wrong password." } },
        { status: 401 },
      ),
    );

    const error = await rejectionOf(apiRequest("/auth/change-password", z.unknown()));

    expect(error).toBeInstanceOf(ApiError);
    expect(refresh).not.toHaveBeenCalled();
  });

  it("puts Retry-After on the ApiError", async () => {
    mockFetch(
      jsonResponse(
        { error: { code: "rate_limited", message: "Slow down." } },
        { status: 429, headers: { "Retry-After": "30" } },
      ),
    );

    const error = await rejectionOf(apiRequest("/auth/login", itemSchema));

    expect(error).toMatchObject({ code: "rate_limited", retryAfterSeconds: 30 });
  });
});

describe("parseRetryAfter", () => {
  it("reads delta-seconds and HTTP dates", () => {
    const now = Date.parse("2026-12-21T10:00:00Z");
    expect(parseRetryAfter("45", now)).toBe(45);
    expect(parseRetryAfter("Mon, 21 Dec 2026 10:01:30 GMT", now)).toBe(90);
    expect(parseRetryAfter("Mon, 21 Dec 2026 09:00:00 GMT", now)).toBe(0);
    expect(parseRetryAfter("soon", now)).toBeUndefined();
    expect(parseRetryAfter(null, now)).toBeUndefined();
  });
});

describe("apiRequestBlob", () => {
  it("returns the bytes of a successful binary response", async () => {
    const fetchMock = vi.fn<typeof fetch>(
      async () =>
        new Response("PNGDATA", { status: 200, headers: { "Content-Type": "image/png" } }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const blob = await apiRequestBlob("/shops/abc/settings/payment/qr");
    expect(await blob.text()).toBe("PNGDATA");
    const headers = new Headers(fetchMock.mock.calls[0]?.[1]?.headers);
    expect(headers.get("Accept")).toContain("image/*");
  });

  it("normalises an error envelope", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>(
        async () =>
          new Response(JSON.stringify({ error: { code: "not_found", message: "No QR." } }), {
            status: 404,
            headers: { "Content-Type": "application/json" },
          }),
      ),
    );
    await expect(apiRequestBlob("/shops/abc/settings/payment/qr")).rejects.toMatchObject({
      code: "not_found",
      status: 404,
    });
  });
});

describe("apiRequestFile", () => {
  const csv = (disposition?: string, status = 200) =>
    new Response("Day,Bills\n2026-12-01,3\n", {
      status,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        ...(disposition ? { "Content-Disposition": disposition } : {}),
      },
    });

  it("downloads with the Bearer header and returns the Content-Disposition filename", async () => {
    configureAuth({ getAccessToken: () => "access-token" });
    const fetchMock = mockFetch(
      csv('attachment; filename="avenza-sales-2026-12-01-to-2026-12-21.csv"'),
    );

    const file = await apiRequestFile("/shops/abc/reports/sales", {
      query: { from: "2026-12-01", to: "2026-12-21", format: "csv" },
      accept: "text/csv, application/json;q=0.9",
    });

    expect(file.filename).toBe("avenza-sales-2026-12-01-to-2026-12-21.csv");
    expect(await file.blob.text()).toContain("2026-12-01,3");
    const [url] = fetchMock.mock.calls[0] ?? [];
    expect(String(url)).toBe(
      "/api/v1/shops/abc/reports/sales?from=2026-12-01&to=2026-12-21&format=csv",
    );
    expect(String(url)).not.toContain("access-token");
    expect(sentHeaders(fetchMock).get("Authorization")).toBe("Bearer access-token");
    expect(sentHeaders(fetchMock).get("Accept")).toContain("text/csv");
  });

  it("refreshes once on a 401 and retries the download with the new token", async () => {
    let token = "expired";
    const refresh = vi.fn(async () => {
      token = "fresh";
      return true;
    });
    configureAuth({ getAccessToken: () => token, refresh });
    const fetchMock = mockFetch(
      jsonResponse({ error: { code: "token_expired", message: "Expired." } }, { status: 401 }),
      csv('attachment; filename="avenza-tax-2026-12-01-to-2026-12-21.csv"'),
    );

    const file = await apiRequestFile("/shops/abc/reports/tax");

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(sentHeaders(fetchMock, 1).get("Authorization")).toBe("Bearer fresh");
    expect(file.filename).toBe("avenza-tax-2026-12-01-to-2026-12-21.csv");
  });

  it("returns a null filename without Content-Disposition and normalises errors", async () => {
    mockFetch(csv());
    expect((await apiRequestFile("/shops/abc/reports/khata")).filename).toBeNull();

    mockFetch(
      jsonResponse(
        { error: { code: "validation_failed", message: "Range too long.", details: [] } },
        { status: 400 },
      ),
    );
    await expect(apiRequestFile("/shops/abc/reports/sales")).rejects.toMatchObject({
      code: "validation_failed",
      status: 400,
    });
  });
});

describe("filenameFromContentDisposition", () => {
  it.each([
    ['attachment; filename="avenza-sales.csv"', "avenza-sales.csv"],
    ["attachment; filename=avenza-sales.csv", "avenza-sales.csv"],
    ["attachment; filename*=UTF-8''avenza%20sales.csv", "avenza sales.csv"],
    [`attachment; filename="old.csv"; filename*=UTF-8''new.csv`, "new.csv"],
    ['attachment; filename="../../etc/passwd"', "passwd"],
    ["attachment", null],
    ['attachment; filename=".."', null],
  ])("%s → %s", (header, expected) => {
    expect(filenameFromContentDisposition(header)).toBe(expected);
  });

  it("returns null for no header", () => {
    expect(filenameFromContentDisposition(null)).toBeNull();
  });
});

describe("apiRequestPageWithSummary and apiRequestWithMeta", () => {
  it("parses data, meta and summary together", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({
          data: [{ id: "a" }],
          meta: { page: 1, pageSize: 20, totalItems: 1, totalPages: 1 },
          summary: { count: 1 },
        }),
      ),
    );
    const result = await apiRequestPageWithSummary(
      "/things",
      z.object({ id: z.string() }),
      z.object({ count: z.number() }),
    );
    expect(result.data).toEqual([{ id: "a" }]);
    expect(result.summary).toEqual({ count: 1 });
    expect(result.meta.totalItems).toBe(1);
  });

  it("rejects a list without its summary as invalid_response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({ data: [], meta: { page: 1, pageSize: 20, totalItems: 0, totalPages: 0 } }),
      ),
    );
    await expect(
      apiRequestPageWithSummary("/things", z.object({}), z.object({ count: z.number() })),
    ).rejects.toMatchObject({ code: "invalid_response" });
  });

  it("parses one object with meta", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({
          data: { account: "x", entries: [] },
          meta: { page: 2, pageSize: 20, totalItems: 30, totalPages: 2 },
        }),
      ),
    );
    const result = await apiRequestWithMeta(
      "/ledger",
      z.object({ account: z.string(), entries: z.array(z.unknown()) }),
    );
    expect(result.data.account).toBe("x");
    expect(result.meta.page).toBe(2);
  });
});
