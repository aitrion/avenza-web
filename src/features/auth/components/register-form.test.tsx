import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import {
  callsTo,
  errorResponse,
  renderWithAppProviders,
  sentJson,
  stubApi,
} from "@/test/auth-fixtures";
import { resetNavigationMock, router } from "@/test/next-navigation";
import { jsonResponse } from "@/test/render";

import { RegisterForm } from "./register-form";

vi.mock("next/navigation", () => import("@/test/next-navigation"));

beforeEach(() => resetNavigationMock());

async function fill(overrides: Partial<Record<string, string>> = {}) {
  const values = {
    "Full name": "Asha Verma",
    Email: "asha@example.com",
    "Mobile number": "98765 43210",
    Password: "long-enough",
    "Confirm password": "long-enough",
    ...overrides,
  };
  const user = userEvent.setup();
  for (const [label, value] of Object.entries(values)) {
    if (value) await user.type(screen.getByLabelText(label), value);
  }
  await user.click(screen.getByRole("button", { name: "Create account" }));
  return user;
}

describe("RegisterForm", () => {
  it("validates password length and confirmation before calling the API", async () => {
    const fetchMock = stubApi({});
    renderWithAppProviders(<RegisterForm />);

    await fill({ Password: "short", "Confirm password": "other" });

    expect(await screen.findByText("Use at least 8 characters.")).toBeInTheDocument();
    expect(screen.getByText("The passwords don't match.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("registers and moves to email verification with the code marked as sent", async () => {
    const fetchMock = stubApi({
      "POST /auth/register": [jsonResponse({ data: { otpSent: true } }, { status: 202 })],
    });
    renderWithAppProviders(<RegisterForm from="/account" />);

    await fill();

    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith(
        "/verify-email?email=asha%40example.com&sent=1&from=%2Faccount",
      ),
    );
    expect(sentJson(callsTo(fetchMock, "POST /auth/register")[0])).toEqual({
      name: "Asha Verma",
      email: "asha@example.com",
      phone: "9876543210",
      password: "long-enough",
    });
  });

  it("puts backend field errors on the matching fields", async () => {
    stubApi({
      "POST /auth/register": [
        jsonResponse(
          {
            error: {
              code: "validation_failed",
              message: "Invalid input",
              details: [
                { field: "email", rule: "unique", message: "This email is already registered." },
              ],
            },
          },
          { status: 422 },
        ),
      ],
    });
    renderWithAppProviders(<RegisterForm />);

    await fill();

    expect(await screen.findByText("This email is already registered.")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
    expect(router.push).not.toHaveBeenCalled();
  });

  it("maps phone_taken to a friendly message", async () => {
    stubApi({ "POST /auth/register": [errorResponse(409, "phone_taken")] });
    renderWithAppProviders(<RegisterForm />);

    await fill();

    expect(
      await screen.findByText("That phone number is already used by another account."),
    ).toBeInTheDocument();
  });
});
