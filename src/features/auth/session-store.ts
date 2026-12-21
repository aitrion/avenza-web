import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

/**
 * In-memory session state for this browser tab: the access token and where the
 * session stands. It is a module singleton (not the per-provider store pattern in
 * src/stores) because the API client, which is not React, must read the token.
 * That is safe because only client code ever writes it: server renders always see
 * the initial `restoring` state, so nothing leaks between requests.
 *
 * Never persisted: a reload starts at `restoring` and the refresh cookie brings
 * the session back. User data is not kept here; it lives in the TanStack Query
 * cache under authKeys.me().
 */

export type SessionStatus =
  /** Checking the refresh cookie (app start). */
  | "restoring"
  | "authenticated"
  | "anonymous"
  /** The session check could not reach the API; we don't know yet. */
  | "unavailable";

export interface SessionState {
  status: SessionStatus;
  accessToken: string | null;
  /** Epoch ms when the access token expires (from `expiresIn`). */
  expiresAt: number | null;
  /** Bumped on every sign-in and sign-out, so late refresh results can be ignored. */
  generation: number;
}

export const INITIAL_SESSION_STATE: SessionState = {
  status: "restoring",
  accessToken: null,
  expiresAt: null,
  generation: 0,
};

export const sessionStore = createStore<SessionState>()(() => ({ ...INITIAL_SESSION_STATE }));

export function useSessionStatus(): SessionStatus {
  return useStore(sessionStore, (state) => state.status);
}

/** Restores the initial state. Tests only. */
export function resetSessionStore(): void {
  sessionStore.setState({ ...INITIAL_SESSION_STATE }, true);
}
