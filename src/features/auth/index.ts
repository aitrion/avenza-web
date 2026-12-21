/** Public surface of the auth feature. */
export { AccountMenu } from "./components/account-menu";
export { AuthProvider } from "./components/auth-provider";
export { RequireAuth } from "./components/require-auth";
export { SignOutButton } from "./components/sign-out-button";
export { useMe, useMemberships, useSignOut } from "./hooks";
export { authKeys, authQueries } from "./queries";
export { getHomePath, getPostLoginPath, loginPathFor, sanitizeReturnPath } from "./routing";
export type { AuthSession, Membership, ShopRole, User } from "./schemas";
export { useSessionStatus, type SessionStatus } from "./session-store";
export { hasPermission, PERMISSIONS, type Permission } from "./permissions";
