import { z } from "zod";

import { apiRequest, isApiError, refreshAccessToken, resetAuthBridge } from "@/lib/api";
import { callsTo, errorResponse, makeSession, makeUser, stubApi } from "@/test/auth-fixtures";
import { jsonResponse } from "@/test/render";

import {
  endSession,
  installAuthBridge,
  restoreSession,
  resetSessionModule,
  setSessionHooks,
  signOut,
  startSession,
} from "./session";
import { resetSessionStore, sessionStore } from "./session-store";

const itemSchema = z.object({ id: z.string() });

function sessionEnvelope(accessToken: string) {
  return jsonResponse({ data: makeSession({ accessToken }) });
}

beforeEach(() => {
  resetSessionStore();
  resetSessionModule();
  resetAuthBridge();
});

describe("restoreSession", () => {
  it("restores the session from the refresh cookie with the CSRF and client headers", async () => {
    const onUser = vi.fn();
    setSessionHooks({ onUser });
    const fetchMock = stubApi({ "POST /auth/refresh": [sessionEnvelope("restored")] });

    await expect(restoreSession()).resolves.toBe(true);

    const state = sessionStore.getState();
    expect(state.status).toBe("authenticated");
    expect(state.accessToken).toBe("restored");
    expect(onUser).toHaveBeenCalledWith(makeUser());
    const [, init] = fetchMock.mock.calls[0] ?? [];
    const headers = new Headers(init?.headers);
    expect(headers.get("X-Requested-With")).toBe("avenza-web");
    expect(headers.get("X-Client")).toBe("web");
    expect(init?.credentials).toBe("same-origin");
    expect(init?.body).toBeUndefined();
  });

  it("treats a 401 from refresh as signed out", async () => {
    stubApi({ "POST /auth/refresh": [errorResponse(401, "unauthorized")] });

    await expect(restoreSession()).resolves.toBe(false);

    expect(sessionStore.getState()).toMatchObject({ status: "anonymous", accessToken: null });
  });

  it("reports unavailable (not signed out) when the API cannot be reached", async () => {
    vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockRejectedValue(new TypeError("offline")));

    await expect(restoreSession()).resolves.toBe(false);

    expect(sessionStore.getState().status).toBe("unavailable");
  });

  it("keeps the session on a rate-limited refresh", async () => {
    startSession(makeSession({ accessToken: "current" }));
    installAuthBridge();
    stubApi({ "POST /auth/refresh": [errorResponse(429, "rate_limited")] });

    await expect(refreshAccessToken()).resolves.toBe(false);

    expect(sessionStore.getState()).toMatchObject({
      status: "authenticated",
      accessToken: "current",
    });
  });
});

describe("401 handling through the API client", () => {
  it("shares one refresh between concurrent 401s and retries each request once", async () => {
    startSession(makeSession({ accessToken: "expired" }));
    installAuthBridge();
    const fetchMock = stubApi({
      "POST /auth/refresh": [sessionEnvelope("fresh")],
      "GET /items": (_url, init) => {
        const auth = new Headers(init?.headers).get("Authorization");
        return auth === "Bearer fresh"
          ? jsonResponse({ data: { id: "1" } })
          : errorResponse(401, "token_expired");
      },
    });

    const results = await Promise.all([
      apiRequest("/items", itemSchema),
      apiRequest("/items", itemSchema),
      apiRequest("/items", itemSchema),
    ]);

    expect(results.map((result) => result.data)).toEqual([{ id: "1" }, { id: "1" }, { id: "1" }]);
    expect(callsTo(fetchMock, "POST /auth/refresh")).toHaveLength(1);
    // Three failed attempts, then three retries with the new token.
    expect(callsTo(fetchMock, "GET /items")).toHaveLength(6);
  });

  it("retries only once even if the retried request is rejected again", async () => {
    startSession(makeSession({ accessToken: "expired" }));
    installAuthBridge();
    const fetchMock = stubApi({
      "POST /auth/refresh": [sessionEnvelope("fresh")],
      "GET /items": () => errorResponse(401, "token_expired"),
    });

    const error = await apiRequest("/items", itemSchema).catch((caught: unknown) => caught);

    expect(isApiError(error) && error.status).toBe(401);
    expect(callsTo(fetchMock, "GET /items")).toHaveLength(2);
    expect(callsTo(fetchMock, "POST /auth/refresh")).toHaveLength(1);
  });

  it("clears the session when the refresh fails, and rejects the request", async () => {
    const onSignedOut = vi.fn();
    setSessionHooks({ onSignedOut });
    startSession(makeSession({ accessToken: "expired" }));
    installAuthBridge();
    const fetchMock = stubApi({
      "POST /auth/refresh": [errorResponse(401, "token_invalid")],
      "GET /items": [errorResponse(401, "token_expired")],
    });

    const error = await apiRequest("/items", itemSchema).catch((caught: unknown) => caught);

    expect(isApiError(error) && error.code).toBe("token_expired");
    expect(sessionStore.getState()).toMatchObject({ status: "anonymous", accessToken: null });
    expect(onSignedOut).toHaveBeenCalledTimes(1);
    expect(callsTo(fetchMock, "GET /items")).toHaveLength(1);
  });

  it("does not refresh for a domain 401 such as invalid_credentials", async () => {
    startSession(makeSession({ accessToken: "valid" }));
    installAuthBridge();
    const fetchMock = stubApi({
      "POST /auth/change-password": [errorResponse(401, "invalid_credentials")],
    });

    const error = await apiRequest("/auth/change-password", z.unknown(), {
      method: "POST",
      body: { currentPassword: "wrong", newPassword: "new-password" },
    }).catch((caught: unknown) => caught);

    expect(isApiError(error) && error.code).toBe("invalid_credentials");
    expect(callsTo(fetchMock, "POST /auth/refresh")).toHaveLength(0);
    expect(sessionStore.getState().status).toBe("authenticated");
  });

  it("ignores a refresh result that arrives after the user signed out", async () => {
    startSession(makeSession({ accessToken: "expired" }));
    installAuthBridge();
    let release: (response: Response) => void = () => undefined;
    stubApi({
      "POST /auth/refresh": () =>
        new Promise<Response>((resolve) => {
          release = resolve;
        }),
    });

    const pending = refreshAccessToken();
    endSession();
    release(sessionEnvelope("late"));

    await expect(pending).resolves.toBe(false);
    expect(sessionStore.getState()).toMatchObject({ status: "anonymous", accessToken: null });
  });
});

describe("signOut", () => {
  it("calls logout-all then logout and clears the session even if the API fails", async () => {
    const onSignedOut = vi.fn();
    setSessionHooks({ onSignedOut });
    startSession(makeSession());
    installAuthBridge();
    const fetchMock = stubApi({
      "POST /auth/logout-all": [new Response(null, { status: 204 })],
      "POST /auth/logout": [errorResponse(500, "internal_error")],
    });

    await signOut({ everywhere: true });

    expect(callsTo(fetchMock, "POST /auth/logout-all")).toHaveLength(1);
    const logout = callsTo(fetchMock, "POST /auth/logout")[0];
    expect(new Headers(logout?.[1]?.headers).get("X-Requested-With")).toBe("avenza-web");
    expect(sessionStore.getState()).toMatchObject({ status: "anonymous", accessToken: null });
    expect(onSignedOut).toHaveBeenCalledTimes(1);
  });
});
