import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { render, type RenderOptions } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";

import { ToastProvider } from "@/components/feedback/toast";
import type { AuthSession, Membership, User } from "@/features/auth/schemas";

import { jsonResponse, makeTestQueryClient } from "./render";

export function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: "665f1c2a9b1e8a0012345678",
    name: "Asha Verma",
    email: "asha@example.com",
    phone: "+919876543210",
    emailVerified: true,
    platformRole: null,
    status: "active",
    createdAt: "2026-01-05T10:00:00Z",
    savedPinCode: null,
    ...overrides,
  };
}

export function makeSession(overrides: Partial<AuthSession> = {}): AuthSession {
  return { accessToken: "access-1", expiresIn: 900, user: makeUser(), ...overrides };
}

export function makeMembership(overrides: Partial<Membership> = {}): Membership {
  return {
    shopId: "665f1c2a9b1e8a00aaaaaaaa",
    shopName: "Sharma General Store",
    role: "owner",
    permissions: [],
    shopStatus: "active",
    shopValid: true,
    ...overrides,
  };
}

export function errorResponse(
  status: number,
  code: string,
  message = "Something went wrong.",
  headers: Record<string, string> = {},
) {
  return jsonResponse({ error: { code, message, requestId: "req-1" } }, { status, headers });
}

type Route = (url: string, init: RequestInit | undefined) => Response | Promise<Response>;

/**
 * Stubs `fetch` with a handler per "METHOD /path" (path without /api/v1). Each
 * handler may be a function or a queue of responses consumed in order.
 */
export function stubApi(routes: Record<string, Route | Response[]>) {
  const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
    const url = typeof input === "string" ? input : input.toString();
    const path = url.replace(/^\/api\/v1/, "").split("?")[0] ?? url;
    const key = `${init?.method ?? "GET"} ${path}`;
    const route = routes[key];
    if (!route) throw new Error(`Unexpected request: ${key}`);
    if (Array.isArray(route)) {
      const next = route.shift();
      if (!next) throw new Error(`No response left for ${key}`);
      return next;
    }
    return route(url, init);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

export function callsTo(fetchMock: ReturnType<typeof stubApi>, key: string) {
  return fetchMock.mock.calls.filter(([input, init]) => {
    const url = typeof input === "string" ? input : input.toString();
    return `${init?.method ?? "GET"} ${url.replace(/^\/api\/v1/, "").split("?")[0]}` === key;
  });
}

export function sentJson(call: Parameters<typeof fetch> | undefined): unknown {
  const body = call?.[1]?.body;
  return typeof body === "string" ? (JSON.parse(body) as unknown) : undefined;
}

/** Renders with a fresh QueryClient and the toast provider, as the app does. */
export function renderWithAppProviders(
  ui: ReactElement,
  {
    queryClient = makeTestQueryClient(),
    ...options
  }: RenderOptions & { queryClient?: QueryClient } = {},
) {
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <ToastProvider>{children}</ToastProvider>
      </QueryClientProvider>
    );
  }
  return { queryClient, ...render(ui, { wrapper: Wrapper, ...options }) };
}
