import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { callsTo, renderWithAppProviders, sentJson, stubApi } from "@/test/auth-fixtures";
import { resetNavigationMock, router } from "@/test/next-navigation";
import { jsonResponse } from "@/test/render";
import { makeShop, SHOP_ID } from "@/test/shop-fixtures";

import { OnboardShop } from "./onboard-shop";

vi.mock("next/navigation", () => import("@/test/next-navigation"));

const SETTINGS = {
  platformName: "AVENZA",
  supportEmail: null,
  supportPhone: null,
  defaultValidityDays: 365,
  marketplaceEnabled: true,
  updatedAt: "2026-12-01T00:00:00Z",
};

beforeEach(() => {
  resetNavigationMock();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-21T06:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

const field = (name: RegExp) => screen.getByLabelText(name);

describe("OnboardShop", () => {
  it("prefills validity from today for the platform's default days", async () => {
    stubApi({ "GET /admin/settings": [jsonResponse({ data: SETTINGS })] });
    renderWithAppProviders(<OnboardShop />);

    expect(await screen.findByLabelText(/^Valid from/)).toHaveValue("2026-12-21");
    expect(field(/^Valid to/)).toHaveValue("2027-12-21");
    expect(screen.getByText("Platform default: 365 days.")).toBeInTheDocument();
  });

  it("blocks submission until mandatory fields, PIN, GSTIN and dates are valid", async () => {
    const fetchMock = stubApi({ "GET /admin/settings": [jsonResponse({ data: SETTINGS })] });
    renderWithAppProviders(<OnboardShop />);
    const user = userEvent.setup();
    await screen.findByLabelText(/^Shop name/);

    await user.click(screen.getByRole("button", { name: "Onboard and send invite" }));

    expect(await screen.findByText("Enter the shop name.")).toBeInTheDocument();
    expect(screen.getByText("Enter the owner's full name.")).toBeInTheDocument();
    expect(
      screen.getByText("Enter the owner's email. The invitation is sent here."),
    ).toBeInTheDocument();
    expect(screen.getByText("Enter the building and street.")).toBeInTheDocument();
    expect(screen.getByText("Choose the state or union territory.")).toBeInTheDocument();
    expect(screen.getByText("Enter a valid 6-digit PIN code.")).toBeInTheDocument();
    expect(field(/^Shop name/)).toHaveAttribute("aria-invalid", "true");

    await user.type(field(/^GST number/), "27ABCDE1234F1X5");
    await user.clear(field(/^Valid to/));
    await user.type(field(/^Valid to/), "2026-12-01");
    await user.click(screen.getByRole("button", { name: "Onboard and send invite" }));

    expect(
      await screen.findByText("Enter a valid 15-character GSTIN, e.g. 27ABCDE1234F1Z5."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("The end date must be on or after the start date."),
    ).toBeInTheDocument();
    expect(callsTo(fetchMock, "POST /admin/shops")).toHaveLength(0);
  });

  it("onboards the shop with the contract body and opens it", async () => {
    const fetchMock = stubApi({
      "GET /admin/settings": [jsonResponse({ data: SETTINGS })],
      "POST /admin/shops": [jsonResponse({ data: makeShop() }, { status: 201 })],
    });
    renderWithAppProviders(<OnboardShop />);
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText(/^Shop name/), "Sharma General Store");
    await user.type(field(/^Owner name/), "Ravi Sharma");
    await user.type(field(/^Owner email/), "ravi@sharma.example");
    await user.type(field(/^Owner mobile/), "98123 45678");
    await user.type(field(/^GST number/), "27abcde1234f1z5");
    await user.type(field(/^Address line 1/), "12 MG Road");
    await user.type(field(/^City or town/), "Pune");
    await user.type(field(/^District/), "Pune");
    await user.selectOptions(field(/^State or union territory/), "Maharashtra");
    await user.type(field(/^PIN code/), "411001");
    await user.click(screen.getByRole("button", { name: "1 month" }));
    await user.click(screen.getByRole("button", { name: "Onboard and send invite" }));

    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith(`/platform-admin/shops/${SHOP_ID}`),
    );
    expect(sentJson(callsTo(fetchMock, "POST /admin/shops")[0])).toEqual({
      name: "Sharma General Store",
      ownerName: "Ravi Sharma",
      owner: { email: "ravi@sharma.example", phone: "9812345678" },
      gstin: "27ABCDE1234F1Z5",
      address: {
        line1: "12 MG Road",
        line2: null,
        city: "Pune",
        district: "Pune",
        state: "Maharashtra",
        pinCode: "411001",
      },
      validFrom: "2026-12-21",
      validTo: "2027-01-20",
    });
    expect(await screen.findByText(/Invitation sent to ravi@sharma.example/)).toBeInTheDocument();
  });

  it("puts backend field errors on the matching fields", async () => {
    stubApi({
      "GET /admin/settings": [jsonResponse({ data: SETTINGS })],
      "POST /admin/shops": [
        jsonResponse(
          {
            error: {
              code: "validation_failed",
              message: "Invalid.",
              details: [{ field: "address.pinCode", rule: "pin", message: "Unknown PIN code." }],
            },
          },
          { status: 400 },
        ),
      ],
    });
    renderWithAppProviders(<OnboardShop />);
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText(/^Shop name/), "Sharma");
    await user.type(field(/^Owner name/), "Ravi Sharma");
    await user.type(field(/^Owner email/), "ravi@sharma.example");
    await user.type(field(/^Address line 1/), "12 MG Road");
    await user.type(field(/^City or town/), "Pune");
    await user.type(field(/^District/), "Pune");
    await user.selectOptions(field(/^State or union territory/), "Maharashtra");
    await user.type(field(/^PIN code/), "999999");
    await user.click(screen.getByRole("button", { name: "Onboard and send invite" }));

    expect(await screen.findByText("Unknown PIN code.")).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });
});
