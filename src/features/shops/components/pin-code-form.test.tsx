import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { LOCATION_STORAGE_KEY, LocationStoreProvider } from "@/stores/location-store";

import { PinCodeForm } from "./pin-code-form";

async function renderForm() {
  await act(async () => {
    render(
      <LocationStoreProvider>
        <PinCodeForm />
      </LocationStoreProvider>,
    );
  });
}

describe("PinCodeForm", () => {
  beforeEach(() => localStorage.clear());

  it("shows a field-level error for an invalid PIN code", async () => {
    const user = userEvent.setup();
    await renderForm();

    await user.type(screen.getByLabelText("PIN code"), "01234");
    await user.click(screen.getByRole("button", { name: "Save PIN code" }));

    expect(await screen.findByText("Enter a valid 6-digit PIN code.")).toBeInTheDocument();
    expect(screen.getByLabelText("PIN code")).toHaveAttribute("aria-invalid", "true");
    expect(localStorage.getItem(LOCATION_STORAGE_KEY)).toBeNull();
  });

  it("saves a valid PIN code to the persisted store", async () => {
    const user = userEvent.setup();
    await renderForm();

    await user.type(screen.getByLabelText("PIN code"), "110001");
    await user.click(screen.getByRole("button", { name: "Save PIN code" }));

    expect(await screen.findByText("110001")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(LOCATION_STORAGE_KEY) ?? "{}")).toMatchObject({
      state: { pinCode: "110001" },
    });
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
});
