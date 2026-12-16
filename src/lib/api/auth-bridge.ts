/**
 * The seam between the API client and the (future) auth module.
 *
 * Nothing is registered yet: auth is a later phase. When it lands, the auth
 * feature calls `configureAuth` with:
 * - `getAccessToken`: reads the access token from memory (never localStorage).
 * - `refresh`: calls POST /auth/refresh (refresh token in an httpOnly cookie) and
 *   resolves `true` when a new access token is available.
 *
 * Concurrent 401s share one in-flight refresh, so a burst of expired requests
 * triggers exactly one refresh call (refresh tokens rotate on every use, and
 * presenting a rotated token again revokes the whole session).
 */

export type AccessTokenGetter = () => string | null;
export type TokenRefresher = () => Promise<boolean>;

interface AuthBridgeConfig {
  getAccessToken?: AccessTokenGetter;
  refresh?: TokenRefresher | null;
}

let accessTokenGetter: AccessTokenGetter = () => null;
let tokenRefresher: TokenRefresher | null = null;
let inFlightRefresh: Promise<boolean> | null = null;

export function configureAuth(config: AuthBridgeConfig): void {
  if (config.getAccessToken) accessTokenGetter = config.getAccessToken;
  if (config.refresh !== undefined) tokenRefresher = config.refresh;
}

/** Restores the unconfigured state. For logout and tests. */
export function resetAuthBridge(): void {
  accessTokenGetter = () => null;
  tokenRefresher = null;
  inFlightRefresh = null;
}

export function getAccessToken(): string | null {
  return accessTokenGetter();
}

export function canRefresh(): boolean {
  return tokenRefresher !== null;
}

/**
 * Starts a refresh, or joins the one already running. Resolves `false` when no
 * refresher is registered or the refresh fails; never rejects.
 */
export function refreshAccessToken(): Promise<boolean> {
  const refresher = tokenRefresher;
  if (!refresher) return Promise.resolve(false);
  inFlightRefresh ??= refresher()
    .catch(() => false)
    .finally(() => {
      inFlightRefresh = null;
    });
  return inFlightRefresh;
}
