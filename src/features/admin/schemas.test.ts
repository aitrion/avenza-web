import { shopSchema } from "@/features/shops/schemas";
import { makeShop } from "@/test/shop-fixtures";

import {
  adminDashboardSchema,
  emptyShopForm,
  platformSettingsFormSchema,
  shopFormSchema,
  shopToForm,
  toCreateShopBody,
  toUpdateShopBody,
  type ShopFormInput,
} from "./schemas";

function validForm(overrides: Partial<ShopFormInput> = {}): ShopFormInput {
  return {
    ...emptyShopForm("2026-12-21", "2027-12-21"),
    name: "Sharma Store",
    ownerName: "Ravi Sharma",
    owner: { email: "ravi@example.com", phone: "" },
    address: {
      line1: "12 MG Road",
      line2: "",
      city: "Pune",
      district: "Pune",
      state: "Maharashtra",
      pinCode: "411001",
    },
    ...overrides,
  };
}

function errorPaths(values: ShopFormInput): string[] {
  const result = shopFormSchema.safeParse(values);
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join("."));
}

describe("shop response schemas", () => {
  it("parses a Shop and treats missing nullable keys as null", () => {
    const raw = { ...makeShop(), extraField: "ignored" } as Record<string, unknown>;
    delete raw.suspendedReason;
    const parsed = shopSchema.parse(raw);
    expect(parsed.suspendedReason).toBeNull();
    expect(parsed).not.toHaveProperty("extraField");
  });

  it("parses the admin dashboard", () => {
    expect(
      adminDashboardSchema.safeParse({
        shops: { total: 3, active: 2, suspended: 1, expired: 0, expiringSoon: 1 },
        customers: { total: 10, newThisMonth: 2 },
        recentShops: [],
        recentActivity: [
          {
            id: "a1",
            action: "shop.create",
            summary: "Onboarded Sharma Store",
            actorName: "Admin",
            shopId: null,
            shopName: null,
            createdAt: "2026-12-21T10:00:00Z",
          },
        ],
      }).success,
    ).toBe(true);
  });
});

describe("shopFormSchema", () => {
  it("requires shop name, owner name, owner email, address, city, district, state and PIN", () => {
    const paths = errorPaths(emptyShopForm("2026-12-21", "2027-12-21"));
    expect(paths).toEqual(
      expect.arrayContaining([
        "name",
        "ownerName",
        "owner.email",
        "address.line1",
        "address.city",
        "address.district",
        "address.state",
        "address.pinCode",
      ]),
    );
    expect(errorPaths(validForm())).toEqual([]);
  });

  it("validates PIN code, GSTIN, phone and location", () => {
    expect(
      errorPaths(validForm({ address: { ...validForm().address, pinCode: "01100" } })),
    ).toEqual(["address.pinCode"]);
    expect(errorPaths(validForm({ gstin: "27ABCDE1234F1X5" }))).toEqual(["gstin"]);
    expect(errorPaths(validForm({ owner: { email: "a@b.co", phone: "12345" } }))).toEqual([
      "owner.phone",
    ]);
    expect(errorPaths(validForm({ location: { lat: "91", lng: "" } }))).toEqual([
      "location.lat",
      "location.lng",
    ]);
  });

  it("requires both validity dates with the end on or after the start", () => {
    expect(errorPaths(validForm({ validTo: "" }))).toEqual(["validTo"]);
    expect(errorPaths(validForm({ validFrom: "2026-12-21", validTo: "2026-12-20" }))).toEqual([
      "validTo",
    ]);
    expect(errorPaths(validForm({ validFrom: "2026-12-21", validTo: "2026-12-21" }))).toEqual([]);
  });
});

describe("shop request bodies", () => {
  it("builds a POST body without empty optional fields", () => {
    const values = shopFormSchema.parse(
      validForm({ gstin: "27abcde1234f1z5", location: { lat: "18.52", lng: "73.85" } }),
    );
    expect(toCreateShopBody(values)).toEqual({
      name: "Sharma Store",
      ownerName: "Ravi Sharma",
      owner: { email: "ravi@example.com" },
      gstin: "27ABCDE1234F1Z5",
      address: {
        line1: "12 MG Road",
        line2: null,
        city: "Pune",
        district: "Pune",
        state: "Maharashtra",
        pinCode: "411001",
      },
      location: { lat: 18.52, lng: 73.85 },
      validFrom: "2026-12-21",
      validTo: "2027-12-21",
    });
  });

  it("builds a PATCH body without the owner, clearing emptied fields with null", () => {
    const form = shopToForm(makeShop());
    const values = shopFormSchema.parse({ ...form, gstin: "", contact: { phone: "", email: "" } });
    const body = toUpdateShopBody(values);
    expect(body).not.toHaveProperty("owner");
    expect(body).toMatchObject({
      gstin: null,
      contact: { phone: null, email: null },
      businessType: "Grocery and kirana",
      location: null,
    });
  });
});

describe("platformSettingsFormSchema", () => {
  it("turns the validity days into a number within range", () => {
    const base = {
      platformName: "AVENZA",
      supportEmail: "",
      supportPhone: "",
      marketplaceEnabled: true,
    };
    expect(platformSettingsFormSchema.parse({ ...base, defaultValidityDays: "365" })).toMatchObject(
      { defaultValidityDays: 365 },
    );
    expect(
      platformSettingsFormSchema.safeParse({ ...base, defaultValidityDays: "0" }).success,
    ).toBe(false);
    expect(
      platformSettingsFormSchema.safeParse({ ...base, defaultValidityDays: "1.5" }).success,
    ).toBe(false);
  });
});
