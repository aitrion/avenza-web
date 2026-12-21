import { ApiError } from "@/lib/api";
import { makeMembership, makeUser } from "@/test/auth-fixtures";

import { decideAccess, type GuardInput } from "./guard";

function input(overrides: Partial<GuardInput> = {}): GuardInput {
  return {
    requirement: "signed-in",
    status: "authenticated",
    pathname: "/account",
    user: { data: makeUser(), error: null },
    memberships: { data: [], error: null },
    ...overrides,
  };
}

const failure = new ApiError({ status: 500, code: "internal_error", message: "Boom" });

describe("decideAccess", () => {
  it("waits while the session is being restored", () => {
    expect(decideAccess(input({ status: "restoring" })).kind).toBe("loading");
  });

  it("reports an unreachable API instead of signing the user out", () => {
    expect(decideAccess(input({ status: "unavailable" }))).toEqual({ kind: "unavailable" });
  });

  it("redirects signed-out users to login with the current page as from", () => {
    expect(
      decideAccess(input({ status: "anonymous", pathname: "/business/aaaaaaaaaaaaaaaaaaaaaaaa" })),
    ).toEqual({ kind: "redirect", to: "/login?from=%2Fbusiness%2Faaaaaaaaaaaaaaaaaaaaaaaa" });
  });

  it("waits for the user, then allows any signed-in user into /account", () => {
    expect(decideAccess(input({ user: { data: undefined, error: null } })).kind).toBe("loading");
    expect(decideAccess(input()).kind).toBe("allowed");
  });

  it("surfaces a failed user load as an error", () => {
    expect(decideAccess(input({ user: { data: undefined, error: failure } }))).toEqual({
      kind: "error",
      error: failure,
    });
  });

  it("allows super admins into platform admin and denies everyone else", () => {
    const admin = makeUser({ platformRole: "super_admin" });
    expect(
      decideAccess(input({ requirement: "super-admin", user: { data: admin, error: null } })).kind,
    ).toBe("allowed");
    expect(decideAccess(input({ requirement: "super-admin" }))).toEqual({
      kind: "denied",
      reason: "not-super-admin",
      home: "/account",
    });
  });

  it("requires a shop membership for the business area", () => {
    const shop = makeMembership();
    expect(
      decideAccess(
        input({ requirement: "shop-member", memberships: { data: undefined, error: null } }),
      ).kind,
    ).toBe("loading");
    expect(
      decideAccess(
        input({ requirement: "shop-member", memberships: { data: [shop], error: null } }),
      ).kind,
    ).toBe("allowed");
    expect(decideAccess(input({ requirement: "shop-member" }))).toEqual({
      kind: "denied",
      reason: "no-membership",
      home: "/account",
    });
    expect(
      decideAccess(
        input({ requirement: "shop-member", memberships: { data: undefined, error: failure } }),
      ).kind,
    ).toBe("error");
  });
});
