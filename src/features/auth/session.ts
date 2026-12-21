import { configureAuth, isApiError, refreshAccessToken } from "@/lib/api";

import * as authApi from "./api";
import type { AuthSession, User } from "./schemas";
import { sessionStore } from "./session-store";

/**
 * Session lifecycle for the web app (AUTH_DESIGN.md, V1_BUILD_SPEC.md M1):
 *
 * - The access token lives only in memory (session-store.ts). The refresh token
 *   is the httpOnly `avenza_rt` cookie; JavaScript never sees it.
 * - On app start `restoreSession()` calls POST /auth/refresh once. A valid cookie
 *   brings the session back; a 401 means "signed out".
 * - The API client calls `refreshSession()` through the auth bridge when a request
 *   gets a 401 for an expired token. The bridge shares one in-flight refresh
 *   between concurrent 401s, then each request retries once.
 * - Refreshes are also serialised across tabs with the Web Locks API. Refresh
 *   tokens rotate, and the backend revokes the whole session if a rotated token
 *   is presented again; two tabs refreshing at once would do exactly that. With
 *   the lock, the second tab waits and then sends the cookie the first one got.
 * - A definitive refresh failure (4xx) ends the session. Guards then send the
 *   user to /login. Network failures keep the current state and report false.
 */

export interface SessionHooks {
  /** A new session arrived (sign-in or refresh): seed the `me` query. */
  onUser?: (user: User) => void;
  /** The session ended after being signed in: clear cached user data. */
  onSignedOut?: () => void;
}

let hooks: SessionHooks = {};
let bridgeInstalled = false;

export function setSessionHooks(next: SessionHooks): void {
  hooks = next;
}

/** Registers the in-memory token and the refresher with the API client. Idempotent. */
export function installAuthBridge(): void {
  if (bridgeInstalled) return;
  configureAuth({
    getAccessToken: () => sessionStore.getState().accessToken,
    refresh: refreshSession,
  });
  bridgeInstalled = true;
}

/** Stores a session returned by login, verify-email, accept-invitation or refresh. */
export function startSession(session: AuthSession, now: number = Date.now()): void {
  sessionStore.setState((state) => ({
    status: "authenticated",
    accessToken: session.accessToken,
    expiresAt: now + session.expiresIn * 1000,
    generation: state.generation + 1,
  }));
  hooks.onUser?.(session.user);
}

/** Forgets the session locally. Does not call the API (see `signOut`). */
export function endSession(): void {
  const wasSignedIn = sessionStore.getState().accessToken !== null;
  sessionStore.setState((state) => ({
    status: "anonymous",
    accessToken: null,
    expiresAt: null,
    generation: state.generation + 1,
  }));
  if (wasSignedIn) hooks.onSignedOut?.();
}

/**
 * Exchanges the refresh cookie for a new access token. Registered as the auth
 * bridge's refresher; call `refreshAccessToken()` from `@/lib/api` instead of this
 * directly, so concurrent callers share one request.
 */
export async function refreshSession(): Promise<boolean> {
  const { generation } = sessionStore.getState();
  const superseded = () => sessionStore.getState().generation !== generation;
  try {
    const session = await withRefreshLock(() => authApi.refresh());
    // Someone signed in or out while this was in flight: their result wins.
    if (superseded()) return sessionStore.getState().status === "authenticated";
    startSession(session);
    return true;
  } catch (error) {
    if (superseded()) return sessionStore.getState().status === "authenticated";
    if (isDefinitiveFailure(error)) {
      endSession();
      return false;
    }
    if (sessionStore.getState().status === "restoring") {
      sessionStore.setState({ status: "unavailable" });
    }
    return false;
  }
}

/** Restores the session from the refresh cookie (app start, or "Try again"). */
export function restoreSession(): Promise<boolean> {
  installAuthBridge();
  const { status } = sessionStore.getState();
  if (status === "authenticated") return Promise.resolve(true);
  if (status !== "restoring") sessionStore.setState({ status: "restoring" });
  return refreshAccessToken();
}

/**
 * Signs out: revokes the session on the server (best effort) and always clears
 * it locally. `everywhere` revokes every session of the user first.
 */
export async function signOut(options: { everywhere?: boolean } = {}): Promise<void> {
  try {
    if (options.everywhere) await authApi.logoutAll();
  } catch {
    // Still sign out locally below.
  }
  try {
    await authApi.logout();
  } catch {
    // Best effort: the cookie expires on its own and the session is cleared here.
  }
  endSession();
}

/** 4xx (except timeouts and rate limits) means the refresh cookie is gone, expired or revoked. */
function isDefinitiveFailure(error: unknown): boolean {
  if (!isApiError(error)) return false;
  return error.status >= 400 && error.status < 500 && error.status !== 408 && error.status !== 429;
}

const REFRESH_LOCK = "avenza-auth-refresh";

function withRefreshLock<T>(task: () => Promise<T>): Promise<T> {
  const locks = typeof navigator === "undefined" ? undefined : navigator.locks;
  if (!locks || typeof locks.request !== "function") return task();
  return locks.request(REFRESH_LOCK, task);
}

/** Resets module state. Tests only. */
export function resetSessionModule(): void {
  hooks = {};
  bridgeInstalled = false;
}
