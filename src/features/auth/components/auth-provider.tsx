"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, type ReactNode } from "react";

import { authKeys } from "../queries";
import { installAuthBridge, restoreSession, setSessionHooks } from "../session";

/**
 * Wires the session into the app once per tab: registers the in-memory token and
 * the refresher with the API client, keeps the `me` query in step with each new
 * session, clears cached data on sign-out, and restores the session from the
 * refresh cookie on load. Renders its children immediately; guards and the
 * header show their own "checking" state while the restore runs.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  useEffect(() => {
    setSessionHooks({
      onUser: (user) => queryClient.setQueryData(authKeys.me(), user),
      onSignedOut: () => queryClient.clear(),
    });
    installAuthBridge();
    // React may run this twice in development; the bridge shares the in-flight refresh.
    void restoreSession();
  }, [queryClient]);

  return children;
}
