import { act, render, screen } from "@testing-library/react";
import type { StateStorage } from "zustand/middleware";

import {
  createLocationStore,
  LOCATION_STORAGE_KEY,
  LocationStoreProvider,
  useLocationHydrated,
  useLocationStore,
} from "./location-store";

function memoryStorage(
  initial: Record<string, string> = {},
): StateStorage & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (name) => data.get(name) ?? null,
    setItem: (name, value) => void data.set(name, value),
    removeItem: (name) => void data.delete(name),
  };
}

describe("createLocationStore", () => {
  it("starts empty and not hydrated", () => {
    const store = createLocationStore(() => memoryStorage());
    expect(store.getState().pinCode).toBeNull();
    expect(store.persist.hasHydrated()).toBe(false);
  });

  it("does not write to storage just by hydrating", async () => {
    const storage = memoryStorage();
    const store = createLocationStore(() => storage);

    await store.persist.rehydrate();

    expect(store.persist.hasHydrated()).toBe(true);
    expect(storage.data.size).toBe(0);
  });

  it("persists only the PIN code", () => {
    const storage = memoryStorage();
    const store = createLocationStore(() => storage);

    store.getState().setPinCode("110001");

    expect(store.getState().pinCode).toBe("110001");
    expect(JSON.parse(storage.data.get(LOCATION_STORAGE_KEY) ?? "{}")).toEqual({
      state: { pinCode: "110001" },
      version: 1,
    });
  });

  it("refuses an invalid PIN code", () => {
    const store = createLocationStore(() => memoryStorage());
    expect(() => store.getState().setPinCode("12")).toThrow();
    expect(store.getState().pinCode).toBeNull();
  });

  it("rehydrates a valid persisted PIN code", async () => {
    const storage = memoryStorage({
      [LOCATION_STORAGE_KEY]: JSON.stringify({ state: { pinCode: "560034" }, version: 1 }),
    });
    const store = createLocationStore(() => storage);

    await store.persist.rehydrate();

    expect(store.getState().pinCode).toBe("560034");
  });

  it("ignores a tampered persisted value", async () => {
    const storage = memoryStorage({
      [LOCATION_STORAGE_KEY]: JSON.stringify({ state: { pinCode: "<script>" }, version: 1 }),
    });
    const store = createLocationStore(() => storage);

    await store.persist.rehydrate();

    expect(store.getState().pinCode).toBeNull();
  });

  it("clears the PIN code", () => {
    const store = createLocationStore(() => memoryStorage());
    store.getState().setPinCode("110001");
    store.getState().clearPinCode();
    expect(store.getState().pinCode).toBeNull();
  });
});

describe("LocationStoreProvider", () => {
  beforeEach(() => localStorage.clear());

  function Reader() {
    const pinCode = useLocationStore((state) => state.pinCode);
    const hasHydrated = useLocationHydrated();
    return <p>{hasHydrated ? `PIN: ${pinCode ?? "none"}` : "hydrating"}</p>;
  }

  it("hydrates from localStorage after mount", async () => {
    localStorage.setItem(
      LOCATION_STORAGE_KEY,
      JSON.stringify({ state: { pinCode: "400001" }, version: 1 }),
    );

    await act(async () => {
      render(
        <LocationStoreProvider>
          <Reader />
        </LocationStoreProvider>,
      );
    });

    expect(await screen.findByText("PIN: 400001")).toBeInTheDocument();
  });

  it("throws a clear error outside the provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Reader />)).toThrow(/LocationStoreProvider/);
  });
});
