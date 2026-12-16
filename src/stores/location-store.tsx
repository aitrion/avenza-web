"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { z } from "zod";
import { useStore } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { createStore } from "zustand/vanilla";

import { pinCodeSchema } from "@/validations/common";

/**
 * The customer's preferred PIN code for shop discovery: small, non-sensitive
 * client state, persisted in localStorage. Never put tokens or server data here.
 *
 * Pattern (Zustand's documented Next.js setup): a store factory plus a context
 * provider, so each browser tab and each server render gets its own store and
 * nothing leaks between requests on the server. Persistence is rehydrated after
 * mount (`skipHydration`), so server and first client render match.
 */

export interface LocationState {
  pinCode: string | null;
}

export interface LocationActions {
  setPinCode: (pinCode: string) => void;
  clearPinCode: () => void;
}

export type LocationStore = LocationState & LocationActions;

export const LOCATION_STORAGE_KEY = "avenza.location";

/** Persisted values are re-validated on load, so a tampered entry is ignored. */
const persistedLocationSchema = z.object({ pinCode: pinCodeSchema.nullable() });

export function createLocationStore(storage: () => StateStorage = () => localStorage) {
  return createStore<LocationStore>()(
    persist(
      (set) => ({
        pinCode: null,
        setPinCode: (pinCode) => set({ pinCode: pinCodeSchema.parse(pinCode) }),
        clearPinCode: () => set({ pinCode: null }),
      }),
      {
        name: LOCATION_STORAGE_KEY,
        version: 1,
        storage: createJSONStorage(storage),
        skipHydration: true,
        partialize: (state) => ({ pinCode: state.pinCode }),
        merge: (persisted, current) => {
          const parsed = persistedLocationSchema.safeParse(persisted);
          return parsed.success ? { ...current, pinCode: parsed.data.pinCode } : current;
        },
      },
    ),
  );
}

export type LocationStoreApi = ReturnType<typeof createLocationStore>;

const LocationStoreContext = createContext<LocationStoreApi | null>(null);

export function LocationStoreProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => createLocationStore());

  useEffect(() => {
    void store.persist.rehydrate();
  }, [store]);

  return <LocationStoreContext.Provider value={store}>{children}</LocationStoreContext.Provider>;
}

function useLocationStoreApi(): LocationStoreApi {
  const store = useContext(LocationStoreContext);
  if (!store) {
    throw new Error("useLocationStore must be used inside <LocationStoreProvider>.");
  }
  return store;
}

export function useLocationStore<T>(selector: (state: LocationStore) => T): T {
  return useStore(useLocationStoreApi(), selector);
}

/**
 * True once the persisted value has been read from storage. Kept outside the
 * store state so that marking hydration never writes to localStorage.
 */
export function useLocationHydrated(): boolean {
  const store = useLocationStoreApi();
  return useSyncExternalStore(
    (onChange) => store.persist.onFinishHydration(onChange),
    () => store.persist.hasHydrated(),
    () => false,
  );
}
