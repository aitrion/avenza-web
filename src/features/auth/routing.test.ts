import { makeMembership } from "@/test/auth-fixtures";

import {
  getHomePath,
  getPostLoginPath,
  isPathAllowedFor,
  loginPathFor,
  sanitizeReturnPath,
} from "./routing";

const customer = { platformRole: null };
const admin = { platformRole: "super_admin" as const };
const shopA = makeMembership({ shopId: "aaaaaaaaaaaaaaaaaaaaaaaa" });
const shopB = makeMembership({ shopId: "bbbbbbbbbbbbbbbbbbbbbbbb" });

describe("sanitizeReturnPath", () => {
  it.each([
    ["/account", "/account"],
    ["/business/aaaaaaaaaaaaaaaaaaaaaaaa?tab=1", "/business/aaaaaaaaaaaaaaaaaaaaaaaa?tab=1"],
    ["  /shops ", "/shops"],
  ])("keeps the same-site path %s", (input, expected) => {
    expect(sanitizeReturnPath(input)).toBe(expected);
  });

  it.each([
    [null],
    [""],
    ["https://evil.example/account"],
    ["//evil.example"],
    ["/\\evil.example"],
    ["account"],
    ["/acc\u0000ount"],
    ["javascript:alert(1)"],
    ["/login"],
    ["/login?from=/account"],
    ["/invite/abc"],
    ["/verify-email?email=a@b.c"],
  ])("rejects %s", (input) => {
    expect(sanitizeReturnPath(input)).toBeNull();
  });
});

describe("getHomePath", () => {
  it("sends super admins to the platform admin area", () => {
    expect(getHomePath(admin, [shopA])).toBe("/platform-admin");
  });

  it("sends a single-shop member straight to that shop", () => {
    expect(getHomePath(customer, [shopA])).toBe("/business/aaaaaaaaaaaaaaaaaaaaaaaa");
  });

  it("sends a multi-shop member to the shop picker", () => {
    expect(getHomePath(customer, [shopA, shopB])).toBe("/business");
  });

  it("sends everyone else to their account", () => {
    expect(getHomePath(customer, [])).toBe("/account");
    expect(getHomePath(customer, null)).toBe("/account");
  });
});

describe("getPostLoginPath", () => {
  it("honours a safe ?from= the user may open", () => {
    expect(
      getPostLoginPath({ user: customer, memberships: [], from: "/account?tab=security" }),
    ).toBe("/account?tab=security");
    expect(
      getPostLoginPath({
        user: customer,
        memberships: [shopA, shopB],
        from: "/business/bbbbbbbbbbbbbbbbbbbbbbbb",
      }),
    ).toBe("/business/bbbbbbbbbbbbbbbbbbbbbbbb");
  });

  it("ignores ?from= pointing at an area the user cannot open", () => {
    expect(getPostLoginPath({ user: customer, memberships: [], from: "/platform-admin" })).toBe(
      "/account",
    );
    expect(
      getPostLoginPath({
        user: customer,
        memberships: [shopA],
        from: "/business/bbbbbbbbbbbbbbbbbbbbbbbb",
      }),
    ).toBe("/business/aaaaaaaaaaaaaaaaaaaaaaaa");
  });

  it("ignores unsafe ?from= values", () => {
    expect(getPostLoginPath({ user: admin, memberships: [], from: "https://evil.example" })).toBe(
      "/platform-admin",
    );
  });
});

describe("isPathAllowedFor", () => {
  it("allows public and account paths for everyone", () => {
    expect(isPathAllowedFor("/shops", customer, null)).toBe(true);
    expect(isPathAllowedFor("/account", customer, null)).toBe(true);
  });

  it("does not treat /businesses as the business area", () => {
    expect(isPathAllowedFor("/businesses", customer, [])).toBe(true);
  });
});

describe("loginPathFor", () => {
  it("adds an encoded return path", () => {
    expect(loginPathFor("/account?tab=security")).toBe("/login?from=%2Faccount%3Ftab%3Dsecurity");
  });

  it("omits the home page and unsafe paths", () => {
    expect(loginPathFor("/")).toBe("/login");
    expect(loginPathFor("//evil.example")).toBe("/login");
  });
});
