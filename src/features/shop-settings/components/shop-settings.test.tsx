import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { authKeys } from "@/features/auth/queries";
import { resetSessionModule, startSession } from "@/features/auth/session";
import { resetSessionStore } from "@/features/auth/session-store";
import { resetAuthBridge } from "@/lib/api";
import {
  callsTo,
  makeMembership,
  makeSession,
  renderWithAppProviders,
  sentJson,
  stubApi,
} from "@/test/auth-fixtures";
import { navigationState, resetNavigationMock } from "@/test/next-navigation";
import { jsonResponse, makeTestQueryClient } from "@/test/render";
import { makeShop, SHOP_ID } from "@/test/shop-fixtures";

import { ShopSettings } from "./shop-settings";

vi.mock("next/navigation", () => import("@/test/next-navigation"));

const OWNER_PERMISSIONS = [
  "shop.view",
  "shop.update",
  "shop.settings.tax",
  "shop.settings.invoice",
  "shop.settings.payment",
];

function renderSettings(permissions: string[], shop = makeShop()) {
  startSession(makeSession());
  const queryClient = makeTestQueryClient();
  queryClient.setQueryData(authKeys.memberships(), [
    makeMembership({ shopId: SHOP_ID, permissions }),
  ]);
  const fetchMock = stubApi({
    [`GET /shops/${SHOP_ID}`]: () => jsonResponse({ data: shop }),
    "GET /me/memberships": () =>
      jsonResponse({ data: [makeMembership({ shopId: SHOP_ID, permissions })] }),
    [`PATCH /shops/${SHOP_ID}/settings/payment`]: (_url, init) => {
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
      return jsonResponse({
        data: makeShop({
          updatedAt: "2026-12-21T10:00:00Z",
          settings: { ...shop.settings, payment: { ...shop.settings.payment, ...body } },
        }),
      });
    },
    [`PUT /shops/${SHOP_ID}/settings/payment/qr`]: () =>
      jsonResponse({
        data: makeShop({
          updatedAt: "2026-12-21T11:00:00Z",
          settings: { ...shop.settings, payment: { ...shop.settings.payment, hasQrImage: true } },
        }),
      }),
    [`GET /shops/${SHOP_ID}/settings/payment/qr`]: () =>
      new Response("PNG", { headers: { "Content-Type": "image/png" } }),
  });
  renderWithAppProviders(<ShopSettings shopId={SHOP_ID} />, { queryClient });
  return fetchMock;
}

beforeEach(() => {
  resetNavigationMock();
  resetSessionStore();
  resetSessionModule();
  resetAuthBridge();
  navigationState.params = { shopId: SHOP_ID };
});

describe("ShopSettings permissions", () => {
  it("is read-only for an employee and hides Payments", async () => {
    renderSettings(["shop.view"]);

    expect(await screen.findByLabelText(/^Shop name/)).toBeDisabled();
    expect(screen.queryByRole("tab", { name: "Payments" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save profile" })).not.toBeInTheDocument();
    expect(
      screen.getAllByText("Only the shop owner can change these settings.").length,
    ).toBeGreaterThan(0);
  });

  it("denies a member without shop.view", async () => {
    renderSettings([]);
    expect(await screen.findByText("You can't see this shop's settings")).toBeInTheDocument();
  });
});

describe("Payments tab", () => {
  it("validates, previews a generated UPI QR and saves the payload", async () => {
    const fetchMock = renderSettings(OWNER_PERMISSIONS);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("tab", { name: "Payments" }));
    const panel = screen.getByRole("tabpanel", { name: "Payments" });
    await user.click(within(panel).getByRole("switch", { name: "UPI" }));
    await user.click(within(panel).getByRole("button", { name: "Save payment details" }));
    expect(
      await within(panel).findByText("Add a UPI ID or upload a QR code to accept UPI."),
    ).toBeInTheDocument();

    await user.type(within(panel).getByLabelText(/^UPI ID/), "sharma@okaxis");
    expect(
      within(panel).getByRole("img", { name: "UPI QR code for sharma@okaxis" }),
    ).toBeInTheDocument();

    await user.click(within(panel).getByRole("button", { name: "Save payment details" }));
    await waitFor(() =>
      expect(callsTo(fetchMock, `PATCH /shops/${SHOP_ID}/settings/payment`)).toHaveLength(1),
    );
    expect(sentJson(callsTo(fetchMock, `PATCH /shops/${SHOP_ID}/settings/payment`)[0])).toEqual({
      acceptCash: true,
      acceptUpi: true,
      acceptBankTransfer: false,
      upiId: "sharma@okaxis",
      upiName: null,
      bank: null,
    });
    expect(await screen.findByText(/Payment details saved/)).toBeInTheDocument();
  });

  it("rejects an oversized QR image without uploading, and uploads a valid one as base64", async () => {
    const fetchMock = renderSettings(OWNER_PERMISSIONS);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("tab", { name: "Payments" }));
    const input = screen.getByLabelText("Choose a UPI QR code image");

    const big = new File([new Uint8Array(300 * 1024 + 1)], "qr.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [big] } });
    expect(await screen.findByText(/Use one of 300 KB or less/)).toBeInTheDocument();
    expect(callsTo(fetchMock, `PUT /shops/${SHOP_ID}/settings/payment/qr`)).toHaveLength(0);

    const small = new File(["PNG"], "qr.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [small] } });
    await waitFor(() =>
      expect(callsTo(fetchMock, `PUT /shops/${SHOP_ID}/settings/payment/qr`)).toHaveLength(1),
    );
    expect(sentJson(callsTo(fetchMock, `PUT /shops/${SHOP_ID}/settings/payment/qr`)[0])).toEqual({
      contentType: "image/png",
      dataBase64: btoa("PNG"),
    });
    expect(await screen.findByText("QR code uploaded.")).toBeInTheDocument();
  });
});
