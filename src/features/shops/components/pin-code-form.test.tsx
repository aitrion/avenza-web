import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { authKeys } from "@/features/auth/queries";
import { resetSessionModule, startSession } from "@/features/auth/session";
import { resetSessionStore } from "@/features/auth/session-store";
import { resetAuthBridge } from "@/lib/api";
import { LOCATION_STORAGE_KEY, LocationStoreProvider } from "@/stores/location-store";
import {
  callsTo,
  makeSession,
  makeUser,
  renderWithAppProviders,
  sentJson,
  stubApi,
} from "@/test/auth-fixtures";
import { jsonResponse, makeTestQueryClient } from "@/test/render";

import { PinCodeForm } from "./pin-code-form";

async function renderForm(options: { signedInAs?: ReturnType<typeof makeUser> } = {}) {
  const queryClient = makeTestQueryClient();
  if (options.signedInAs) {
    startSession(makeSession({ user: options.signedInAs }));
    queryClient.setQueryData(authKeys.me(), options.signedInAs);
  }
  await act(async () => {
    renderWithAppProviders(
      <LocationStoreProvider>
        <PinCodeForm />
      </LocationStoreProvider>,
      { queryClient },
    );
  });
  return queryClient;
}

function storedPinCode(): unknown {
  return (JSON.parse(localStorage.getItem(LOCATION_STORAGE_KEY) ?? "{}") as { state?: unknown })
    .state;
}

describe("PinCodeForm", () => {
  beforeEach(() => {
    localStorage.clear();
    resetSessionStore();
    resetSessionModule();
    resetAuthBridge();
  });

  it("shows a field-level error for an invalid PIN code", async () => {
    const user = userEvent.setup();
    await renderForm();

    await user.type(screen.getByLabelText("PIN code"), "01234");
    await user.click(screen.getByRole("button", { name: "Save PIN code" }));

    expect(await screen.findByText("Enter a valid 6-digit PIN code.")).toBeInTheDocument();
    expect(screen.getByLabelText("PIN code")).toHaveAttribute("aria-invalid", "true");
    expect(localStorage.getItem(LOCATION_STORAGE_KEY)).toBeNull();
  });

  it("saves a valid PIN code on the device when signed out, without calling the API", async () => {
    const fetchMock = stubApi({});
    const user = userEvent.setup();
    await renderForm();

    await user.type(screen.getByLabelText("PIN code"), "110001");
    await user.click(screen.getByRole("button", { name: "Save PIN code" }));

    expect(await screen.findByText("110001")).toBeInTheDocument();
    expect(storedPinCode()).toMatchObject({ pinCode: "110001" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("prefills the saved PIN code and can clear it", async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      LOCATION_STORAGE_KEY,
      JSON.stringify({ state: { pinCode: "560034" }, version: 1 }),
    );
    await renderForm();

    expect(await screen.findByDisplayValue("560034")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clear" }));

    expect(screen.getByLabelText("PIN code")).toHaveValue("");
    expect(screen.queryByText(/Saved PIN code/)).not.toBeInTheDocument();
  });

  it("also saves the PIN code on the account when signed in (PATCH /me)", async () => {
    const account = makeUser();
    const fetchMock = stubApi({
      "PATCH /me": () => jsonResponse({ data: { ...account, savedPinCode: "854104" } }),
    });
    const user = userEvent.setup();
    const queryClient = await renderForm({ signedInAs: account });

    await user.type(screen.getByLabelText("PIN code"), "854104");
    await user.click(screen.getByRole("button", { name: "Save PIN code" }));

    await waitFor(() => expect(callsTo(fetchMock, "PATCH /me")).toHaveLength(1));
    expect(sentJson(callsTo(fetchMock, "PATCH /me")[0])).toEqual({ savedPinCode: "854104" });
    expect(storedPinCode()).toMatchObject({ pinCode: "854104" });
    await waitFor(() =>
      expect(queryClient.getQueryData(authKeys.me())).toMatchObject({ savedPinCode: "854104" }),
    );
  });

  it("prefills an empty device from the account's saved PIN code", async () => {
    stubApi({});
    await renderForm({ signedInAs: makeUser({ savedPinCode: "411001" }) });

    expect(await screen.findByDisplayValue("411001")).toBeInTheDocument();
    expect(storedPinCode()).toMatchObject({ pinCode: "411001" });
  });

  it("keeps this device's PIN code over the account's", async () => {
    stubApi({});
    localStorage.setItem(
      LOCATION_STORAGE_KEY,
      JSON.stringify({ state: { pinCode: "560034" }, version: 1 }),
    );
    await renderForm({ signedInAs: makeUser({ savedPinCode: "411001" }) });

    expect(await screen.findByDisplayValue("560034")).toBeInTheDocument();
  });

  it("clears the account's PIN code too when signed in", async () => {
    const account = makeUser({ savedPinCode: "411001" });
    const fetchMock = stubApi({
      "PATCH /me": () => jsonResponse({ data: { ...account, savedPinCode: null } }),
    });
    const user = userEvent.setup();
    await renderForm({ signedInAs: account });

    await screen.findByDisplayValue("411001");
    await user.click(screen.getByRole("button", { name: "Clear" }));

    await waitFor(() => expect(callsTo(fetchMock, "PATCH /me")).toHaveLength(1));
    expect(sentJson(callsTo(fetchMock, "PATCH /me")[0])).toEqual({ savedPinCode: null });
  });
});
