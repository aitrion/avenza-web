import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { resetAuthBridge } from "@/lib/api";
import {
  callsTo,
  errorResponse,
  makeMembership,
  makeSession,
  makeUser,
  renderWithAppProviders,
  sentJson,
  stubApi,
} from "@/test/auth-fixtures";
import { resetNavigationMock, router } from "@/test/next-navigation";
import { jsonResponse, makeTestQueryClient } from "@/test/render";

import { authKeys } from "../queries";
import { resetSessionModule, startSession } from "../session";
import { resetSessionStore } from "../session-store";
import { InvitationView } from "./invitation-view";

vi.mock("next/navigation", () => import("@/test/next-navigation"));

const TOKEN = "tok-123";
const SHOP_ID = "aaaaaaaaaaaaaaaaaaaaaaaa";

function invitation(userExists: boolean) {
  return jsonResponse({
    data: { email: "asha@example.com", shopName: "Sharma Store", role: "employee", userExists },
  });
}

beforeEach(() => {
  resetNavigationMock();
  resetSessionStore();
  resetSessionModule();
  resetAuthBridge();
});

describe("InvitationView: existing account (M1 amendment)", () => {
  it("asks for the existing password, offers a reset link and sends the password", async () => {
    const fetchMock = stubApi({
      [`GET /auth/invitations/${TOKEN}`]: [invitation(true)],
      "POST /auth/invitations/accept": [jsonResponse({ data: makeSession() })],
      "GET /me/memberships": [jsonResponse({ data: [makeMembership({ shopId: SHOP_ID })] })],
    });
    renderWithAppProviders(<InvitationView token={TOKEN} />);

    const password = await screen.findByLabelText("Password");
    expect(screen.getByRole("link", { name: "Forgot password?" })).toHaveAttribute(
      "href",
      "/forgot-password?email=asha%40example.com",
    );
    // Name and new-password fields are only for brand-new accounts.
    expect(screen.queryByLabelText("Full name")).not.toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Accept invitation" }));
    expect(await screen.findByText("Enter your password.")).toBeInTheDocument();
    expect(callsTo(fetchMock, "POST /auth/invitations/accept")).toHaveLength(0);

    await user.type(password, "my-old-password");
    await user.click(screen.getByRole("button", { name: "Accept invitation" }));

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith(`/business/${SHOP_ID}`));
    expect(sentJson(callsTo(fetchMock, "POST /auth/invitations/accept")[0])).toEqual({
      token: TOKEN,
      password: "my-old-password",
    });
  });

  it("shows invalid_credentials on the password field", async () => {
    stubApi({
      [`GET /auth/invitations/${TOKEN}`]: [invitation(true)],
      "POST /auth/invitations/accept": [errorResponse(401, "invalid_credentials", "Wrong.")],
    });
    renderWithAppProviders(<InvitationView token={TOKEN} />);

    const user = userEvent.setup();
    await user.type(await screen.findByLabelText("Password"), "wrong-password");
    await user.click(screen.getByRole("button", { name: "Accept invitation" }));

    expect(
      await screen.findByText(
        "That password is incorrect. Use the password of your AVENZA account.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toHaveAttribute("aria-invalid", "true");
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("accepts with one tap when already signed in as the invited email", async () => {
    startSession(makeSession());
    const queryClient = makeTestQueryClient();
    queryClient.setQueryData(authKeys.me(), makeUser({ email: "asha@example.com" }));
    const fetchMock = stubApi({
      [`GET /auth/invitations/${TOKEN}`]: [invitation(true)],
      "POST /auth/invitations/accept": [jsonResponse({ data: makeSession() })],
      "GET /me/memberships": [jsonResponse({ data: [makeMembership({ shopId: SHOP_ID })] })],
    });
    renderWithAppProviders(<InvitationView token={TOKEN} />, { queryClient });

    await userEvent.setup().click(await screen.findByRole("button", { name: "Accept invitation" }));

    await waitFor(() => expect(router.replace).toHaveBeenCalled());
    expect(screen.queryByLabelText("Password")).not.toBeInTheDocument();
    expect(sentJson(callsTo(fetchMock, "POST /auth/invitations/accept")[0])).toEqual({
      token: TOKEN,
    });
  });
});

describe("InvitationView: new account", () => {
  it("collects name and a new password", async () => {
    const fetchMock = stubApi({
      [`GET /auth/invitations/${TOKEN}`]: [invitation(false)],
      "POST /auth/invitations/accept": [jsonResponse({ data: makeSession() })],
      "GET /me/memberships": [jsonResponse({ data: [] })],
    });
    renderWithAppProviders(<InvitationView token={TOKEN} />);

    const user = userEvent.setup();
    await user.type(await screen.findByLabelText("Full name"), "Asha Verma");
    await user.type(screen.getByLabelText("Password"), "new-password-1");
    await user.type(screen.getByLabelText("Confirm password"), "new-password-1");
    await user.click(screen.getByRole("button", { name: "Accept and set password" }));

    await waitFor(() => expect(router.replace).toHaveBeenCalled());
    expect(sentJson(callsTo(fetchMock, "POST /auth/invitations/accept")[0])).toEqual({
      token: TOKEN,
      name: "Asha Verma",
      password: "new-password-1",
    });
  });
});
