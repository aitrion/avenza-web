import { screen, waitFor } from "@testing-library/react";

import {
  makeMembership,
  makeSession,
  makeUser,
  renderWithAppProviders,
  stubApi,
} from "@/test/auth-fixtures";
import { navigationState, resetNavigationMock, router } from "@/test/next-navigation";
import { jsonResponse, makeTestQueryClient } from "@/test/render";

import { authKeys } from "../queries";
import { resetSessionModule, startSession } from "../session";
import { resetSessionStore, sessionStore } from "../session-store";
import { RequireAuth } from "./require-auth";

vi.mock("next/navigation", () => import("@/test/next-navigation"));

/** A query client that already knows the signed-in user, as after sign-in. */
function signedInClient(user = makeUser()) {
  const queryClient = makeTestQueryClient();
  queryClient.setQueryData(authKeys.me(), user);
  return queryClient;
}

beforeEach(() => {
  resetNavigationMock();
  resetSessionStore();
  resetSessionModule();
});

describe("RequireAuth", () => {
  it("shows a spinner while the session is restoring", () => {
    renderWithAppProviders(
      <RequireAuth requirement="signed-in">
        <p>Secret</p>
      </RequireAuth>,
    );
    expect(screen.getByText("Checking your session…")).toBeInTheDocument();
    expect(screen.queryByText("Secret")).not.toBeInTheDocument();
  });

  it("sends signed-out users to login with a return path", async () => {
    navigationState.pathname = "/account";
    sessionStore.setState({ status: "anonymous" });
    renderWithAppProviders(
      <RequireAuth requirement="signed-in">
        <p>Secret</p>
      </RequireAuth>,
    );
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/login?from=%2Faccount"));
    expect(screen.queryByText("Secret")).not.toBeInTheDocument();
  });

  it("renders the area for a member and denies a customer without a shop", async () => {
    startSession(makeSession());
    stubApi({ "GET /me/memberships": [jsonResponse({ data: [] })] });
    const { unmount } = renderWithAppProviders(
      <RequireAuth requirement="shop-member">
        <p>Business area</p>
      </RequireAuth>,
      { queryClient: signedInClient() },
    );

    expect(await screen.findByText("You're not part of a shop yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to my account area" })).toHaveAttribute(
      "href",
      "/account",
    );
    unmount();

    stubApi({ "GET /me/memberships": [jsonResponse({ data: [makeMembership()] })] });
    renderWithAppProviders(
      <RequireAuth requirement="shop-member">
        <p>Business area</p>
      </RequireAuth>,
      { queryClient: signedInClient() },
    );
    expect(await screen.findByText("Business area")).toBeInTheDocument();
  });

  it("denies the platform admin area to non-admins", async () => {
    startSession(makeSession());
    stubApi({ "GET /me/memberships": [jsonResponse({ data: [] })] });
    renderWithAppProviders(
      <RequireAuth requirement="super-admin">
        <p>Admin</p>
      </RequireAuth>,
      { queryClient: signedInClient() },
    );

    expect(await screen.findByText("This area is for AVENZA administrators")).toBeInTheDocument();
    expect(screen.queryByText("Admin")).not.toBeInTheDocument();
  });

  it("lets a super admin into the platform admin area", async () => {
    startSession(makeSession());
    stubApi({ "GET /me/memberships": [jsonResponse({ data: [] })] });
    renderWithAppProviders(
      <RequireAuth requirement="super-admin">
        <p>Admin</p>
      </RequireAuth>,
      { queryClient: signedInClient(makeUser({ platformRole: "super_admin" })) },
    );

    expect(await screen.findByText("Admin")).toBeInTheDocument();
  });
});
