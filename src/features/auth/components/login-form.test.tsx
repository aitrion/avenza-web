import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { resetAuthBridge } from "@/lib/api";
import {
  callsTo,
  errorResponse,
  makeMembership,
  makeSession,
  renderWithAppProviders,
  sentJson,
  stubApi,
} from "@/test/auth-fixtures";
import { resetNavigationMock, router } from "@/test/next-navigation";
import { jsonResponse } from "@/test/render";

import { resetSessionModule } from "../session";
import { resetSessionStore, sessionStore } from "../session-store";
import { LoginForm } from "./login-form";

vi.mock("next/navigation", () => import("@/test/next-navigation"));

beforeEach(() => {
  resetNavigationMock();
  resetSessionStore();
  resetSessionModule();
  resetAuthBridge();
});

async function fillAndSubmit(identifier: string, password: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Email or phone number"), identifier);
  await user.type(screen.getByLabelText("Password"), password);
  await user.click(screen.getByRole("button", { name: "Sign in" }));
  return user;
}

describe("LoginForm", () => {
  it("shows field errors and does not call the API for invalid input", async () => {
    const fetchMock = stubApi({});
    renderWithAppProviders(<LoginForm />);

    await userEvent.setup().click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Enter your email or phone number.")).toBeInTheDocument();
    expect(screen.getByText("Enter your password.")).toBeInTheDocument();
    expect(screen.getByLabelText("Email or phone number")).toHaveAttribute("aria-invalid", "true");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("signs in, keeps the token in memory and routes a single-shop owner to the shop", async () => {
    const shop = makeMembership({ shopId: "aaaaaaaaaaaaaaaaaaaaaaaa" });
    const fetchMock = stubApi({
      "POST /auth/login": [jsonResponse({ data: makeSession({ accessToken: "fresh" }) })],
      "GET /me/memberships": [jsonResponse({ data: [shop] })],
    });
    renderWithAppProviders(<LoginForm />);

    await fillAndSubmit("98765 43210", "secret-pass");

    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith("/business/aaaaaaaaaaaaaaaaaaaaaaaa"),
    );
    expect(sentJson(callsTo(fetchMock, "POST /auth/login")[0])).toEqual({
      identifier: "9876543210",
      password: "secret-pass",
    });
    expect(sessionStore.getState()).toMatchObject({
      status: "authenticated",
      accessToken: "fresh",
    });
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it("honours a permitted ?from= return path", async () => {
    stubApi({
      "POST /auth/login": [jsonResponse({ data: makeSession() })],
      "GET /me/memberships": [jsonResponse({ data: [] })],
    });
    renderWithAppProviders(<LoginForm from="/account?tab=security" />);

    await fillAndSubmit("asha@example.com", "secret-pass");

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/account?tab=security"));
  });

  it("shows a friendly message for wrong credentials without refreshing", async () => {
    const fetchMock = stubApi({
      "POST /auth/login": [errorResponse(401, "invalid_credentials", "Invalid credentials")],
    });
    renderWithAppProviders(<LoginForm />);

    await fillAndSubmit("asha@example.com", "wrong-pass");

    expect(
      await screen.findByText("The email/phone number or password is incorrect."),
    ).toBeInTheDocument();
    expect(callsTo(fetchMock, "POST /auth/refresh")).toHaveLength(0);
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("shows the Retry-After wait when rate limited", async () => {
    stubApi({
      "POST /auth/login": [
        errorResponse(429, "rate_limited", "Too many requests", { "Retry-After": "120" }),
      ],
    });
    renderWithAppProviders(<LoginForm />);

    await fillAndSubmit("asha@example.com", "secret-pass");

    expect(
      await screen.findByText(/Too many attempts\. Please wait 2 minutes and try again\./),
    ).toBeInTheDocument();
  });

  it("offers to send a verification code when the email is not verified", async () => {
    const fetchMock = stubApi({
      "POST /auth/login": [errorResponse(403, "email_not_verified")],
      "POST /auth/resend-otp": [new Response(null, { status: 202 })],
    });
    renderWithAppProviders(<LoginForm from="/account" />);

    const user = await fillAndSubmit("asha@example.com", "secret-pass");
    await user.click(await screen.findByRole("button", { name: "Send me a code" }));

    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith(
        "/verify-email?email=asha%40example.com&sent=1&from=%2Faccount",
      ),
    );
    expect(sentJson(callsTo(fetchMock, "POST /auth/resend-otp")[0])).toEqual({
      email: "asha@example.com",
      purpose: "verify_email",
    });
  });
});
