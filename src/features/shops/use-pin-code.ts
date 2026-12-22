"use client";

import { useCallback, useEffect, useRef } from "react";

import { useMe, useUpdateMeMutation } from "@/features/auth/hooks";
import { useSessionStatus } from "@/features/auth/session-store";
import { useLocationHydrated, useLocationStore } from "@/stores/location-store";

/**
 * The customer's marketplace PIN code. It lives on the device (localStorage,
 * through the location store) so browsing works signed out. For a signed-in
 * user it is also saved on the account (`PATCH /me {savedPinCode}`), and a
 * device with nothing saved yet is prefilled from `User.savedPinCode` once.
 * Saving to the account is best effort: the device copy always works.
 */
export function usePinCode() {
  const pinCode = useLocationStore((state) => state.pinCode);
  const hydrated = useLocationHydrated();
  const setLocal = useLocationStore((state) => state.setPinCode);
  const clearLocal = useLocationStore((state) => state.clearPinCode);
  const status = useSessionStatus();
  const me = useMe();
  const update = useUpdateMeMutation();
  const user = status === "authenticated" ? me.data : undefined;
  const accountPinCode = user?.savedPinCode ?? null;
  /** The user whose account PIN code has been offered to this device already. */
  const prefilledFor = useRef<string | null>(null);

  useEffect(() => {
    if (!hydrated || !user || prefilledFor.current === user.id) return;
    prefilledFor.current = user.id;
    if (pinCode === null && user.savedPinCode) setLocal(user.savedPinCode);
  }, [hydrated, user, pinCode, setLocal]);

  const { mutate } = update;

  const save = useCallback(
    (next: string) => {
      setLocal(next);
      if (user && accountPinCode !== next) {
        mutate({ savedPinCode: next }, { onError: () => undefined });
      }
    },
    [setLocal, user, accountPinCode, mutate],
  );

  const clear = useCallback(() => {
    clearLocal();
    if (user && accountPinCode !== null) {
      mutate({ savedPinCode: null }, { onError: () => undefined });
    }
  }, [clearLocal, user, accountPinCode, mutate]);

  return { pinCode: hydrated ? pinCode : null, hydrated, signedIn: Boolean(user), save, clear };
}
