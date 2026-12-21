import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { resetAuthBridge } from "@/lib/api";
import {
  callsTo,
  errorResponse,
  makeSession,
  renderWithAppProviders,
  sentJson,
  stubApi,
} from "@/test/auth-fixtures";
import { resetNavigationMock, router } from "@/test/next-navigation";
import { jsonResponse } from "@/test/render";

import { resetSessionModule } from "../session";
import { resetSessionStore, sessionStore } from "../session-store";
import { VerifyEmailForm } from "./verify-email-form";

vi.mock("next/navigation", () => import("@/test/next-navigation"));

beforeEach(() => {
  resetNavigationMock();
  resetSessionStore();
  resetSessionModule();
  resetAuthBridge();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("VerifyEmailForm", () => {
  it("verifies the code, signs in and routes a customer to /account", async () => {
    const fetchMock = stubApi({
      "POST /auth/verify-email": [jsonResponse({ data: makeSession({ accessToken: "verified" }) })],
      "GET /me/memberships": [jsonResponse({ data: [] })],
    });
    renderWithAppProviders(<VerifyEmailForm defaultEmail="asha@example.com" codeSent />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText("6-digit code"), "123456");
    await user.click(screen.getByRole("button", { name: "Verify email" }));

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/account"));
    expect(sentJson(callsTo(fetchMock, "POST /auth/verify-email")[0])).toEqual({
      email: "asha@example.com",
      code: "123456",
    });
    expect(sessionStore.getState().accessToken).toBe("verified");
  });

  it("rejects a code that is not six digits", async () => {
    const fetchMock = stubApi({});
    renderWithAppProviders(<VerifyEmailForm defaultEmail="asha@example.com" />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText("6-digit code"), "12a");
    await user.click(screen.getByRole("button", { name: "Verify email" }));

    expect(await screen.findByText("Enter the 6-digit code from the email.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows otp_invalid on the code field", async () => {
    stubApi({ "POST /auth/verify-email": [errorResponse(400, "otp_invalid")] });
    renderWithAppProviders(<VerifyEmailForm defaultEmail="asha@example.com" />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText("6-digit code"), "000000");
    await user.click(screen.getByRole("button", { name: "Verify email" }));

    expect(await screen.findByText(/That code isn't right/)).toBeInTheDocument();
    expect(screen.getByLabelText("6-digit code")).toHaveAttribute("aria-invalid", "true");
  });

  it("starts with a 60 second resend cooldown after registration, then allows a resend", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const fetchMock = stubApi({ "POST /auth/resend-otp": [new Response(null, { status: 202 })] });
    renderWithAppProviders(<VerifyEmailForm defaultEmail="asha@example.com" codeSent />);

    const resend = screen.getByRole("button", { name: "Resend code" });
    expect(resend).toBeDisabled();
    expect(screen.getByText("You can ask for a new code in 60s.")).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(resend).toBeEnabled();

    await userEvent.setup({ advanceTimers: vi.advanceTimersByTime }).click(resend);

    await waitFor(() => expect(callsTo(fetchMock, "POST /auth/resend-otp")).toHaveLength(1));
    expect(sentJson(callsTo(fetchMock, "POST /auth/resend-otp")[0])).toEqual({
      email: "asha@example.com",
      purpose: "verify_email",
    });
    expect(await screen.findByText("You can ask for a new code in 60s.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Resend code" })).toBeDisabled();
  });

  it("uses the server's Retry-After when the resend is on cooldown", async () => {
    stubApi({
      "POST /auth/resend-otp": [
        errorResponse(429, "otp_resend_cooldown", "Wait", { "Retry-After": "42" }),
      ],
    });
    renderWithAppProviders(<VerifyEmailForm defaultEmail="asha@example.com" />);

    await userEvent.setup().click(screen.getByRole("button", { name: "Send code" }));

    expect(
      await screen.findByText("A code was sent recently. You can ask for a new one in 42 seconds."),
    ).toBeInTheDocument();
    expect(screen.getByText("You can ask for a new code in 42s.")).toBeInTheDocument();
  });
});
