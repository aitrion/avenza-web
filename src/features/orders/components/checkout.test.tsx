import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { authKeys } from "@/features/auth/queries";
import { resetSessionModule, startSession } from "@/features/auth/session";
import { resetSessionStore } from "@/features/auth/session-store";
import { ApiError, resetAuthBridge } from "@/lib/api";
import { CartStoreProvider, createCartStore } from "@/stores/cart-store";
import {
  callsTo,
  errorResponse,
  makeSession,
  makeUser,
  renderWithAppProviders,
  sentJson,
  stubApi,
} from "@/test/auth-fixtures";
import { PRODUCT_ID } from "@/test/catalog-fixtures";
import {
  makeMarketShop,
  makeOrder,
  makeOrderItem,
  makeOrderPreview,
  makePaymentOptions,
  ORDER_ID,
  SECOND_PRODUCT_ID,
} from "@/test/marketplace-fixtures";
import { resetNavigationMock, router } from "@/test/next-navigation";
import { jsonResponse, makeTestQueryClient } from "@/test/render";
import { SHOP_ID } from "@/test/shop-fixtures";

import { availablePaymentModes, lineIssuesFrom, toOrderBody } from "../checkout";
import { orderPreviewSchema, orderSchema } from "../schemas";
import { CheckoutView } from "./checkout-view";

vi.mock("next/navigation", () => import("@/test/next-navigation"));

const SHOP = { id: SHOP_ID, slug: "sharma-general-store", name: "Sharma General Store" };

function makeCart(lines: { productId: string; name: string; quantity: number }[]) {
  const cart = createCartStore();
  for (const line of lines) {
    cart.getState().add(
      SHOP,
      {
        productId: line.productId,
        name: line.name,
        unit: "pcs",
        packSize: null,
        sellingPricePaise: 2500,
        mrpPaise: null,
      },
      line.quantity,
    );
  }
  return cart;
}

type Routes = Parameters<typeof stubApi>[0];

async function setup({
  routes = {},
  cart = makeCart([{ productId: PRODUCT_ID, name: "Parle-G Biscuits", quantity: 2 }]),
  options = makePaymentOptions(),
  shop = makeMarketShop(),
}: {
  routes?: Routes;
  cart?: ReturnType<typeof createCartStore>;
  options?: ReturnType<typeof makePaymentOptions>;
  shop?: ReturnType<typeof makeMarketShop>;
} = {}) {
  const user = makeUser();
  startSession(makeSession({ user }));
  const queryClient = makeTestQueryClient();
  queryClient.setQueryData(authKeys.me(), user);
  const fetchMock = stubApi({
    [`GET /marketplace/shops/${SHOP_ID}`]: () => jsonResponse({ data: shop }),
    [`GET /marketplace/shops/${SHOP_ID}/payment-options`]: () => jsonResponse({ data: options }),
    "POST /orders/preview": () => jsonResponse({ data: makeOrderPreview() }),
    ...routes,
  });
  const userEvents = userEvent.setup();
  await act(async () => {
    renderWithAppProviders(
      <CartStoreProvider store={cart}>
        <CheckoutView />
      </CartStoreProvider>,
      { queryClient },
    );
  });
  return { fetchMock, user: userEvents, cart };
}

const placeButton = () => screen.getByRole("button", { name: /Place order/ });

beforeEach(() => {
  localStorage.clear();
  resetNavigationMock();
  resetSessionStore();
  resetSessionModule();
  resetAuthBridge();
});

describe("order schemas and checkout helpers", () => {
  it("parse the contract fixtures", () => {
    expect(orderSchema.parse(makeOrder()).orderNumber).toBe("ORD-000042");
    expect(
      orderPreviewSchema.parse({ ...makeOrderPreview(), id: null, orderNumber: null }),
    ).toMatchObject({ totals: { grandTotalPaise: 5900 } });
    const structured = orderSchema.parse({
      ...makeOrder(),
      deliveryAddress: { line1: "4 Station Road", city: "Pune", pinCode: "411001" },
    });
    expect(structured.deliveryAddress).toBe("4 Station Road, Pune, 411001");
  });

  it("offers only modes that are switched on and filled in", () => {
    expect(availablePaymentModes(makePaymentOptions())).toEqual(["upi", "bank_transfer", "cash"]);
    expect(
      availablePaymentModes(
        makePaymentOptions({ upiId: null, qrImageUrl: null, bank: null, acceptCash: false }),
      ),
    ).toEqual([]);
    expect(
      availablePaymentModes(
        makePaymentOptions({ upiId: null, hasQrImage: true, qrImageUrl: "/api/v1/x/payment-qr" }),
      ),
    ).toContain("upi");
  });

  it("reads per-line stock and availability problems", () => {
    const stock = new ApiError({
      status: 409,
      code: "insufficient_stock",
      message: "Not enough stock.",
      details: [{ productId: PRODUCT_ID, available: 1 }, { productId: SECOND_PRODUCT_ID }],
    });
    expect(lineIssuesFrom(stock)).toEqual({
      [PRODUCT_ID]: { kind: "stock", available: 1 },
      [SECOND_PRODUCT_ID]: { kind: "stock", available: null },
    });
    const unavailable = new ApiError({
      status: 409,
      code: "product_unavailable",
      message: "Unavailable.",
      details: { productId: PRODUCT_ID },
    });
    expect(lineIssuesFrom(unavailable)).toEqual({ [PRODUCT_ID]: { kind: "unavailable" } });
    expect(lineIssuesFrom(new Error("network"))).toEqual({});
  });

  it("leaves the note and reference out of the preview body", () => {
    const values = {
      fulfilment: "pickup" as const,
      deliveryAddress: "ignored for pickup",
      note: "Pack separately",
      paymentMode: "upi" as const,
      reference: "412345678901",
    };
    const lines = makeCart([{ productId: PRODUCT_ID, name: "Biscuits", quantity: 2 }]).getState()
      .lines;
    expect(toOrderBody(SHOP_ID, lines, values, { forPreview: true })).toEqual({
      shopId: SHOP_ID,
      fulfilment: "pickup",
      items: [{ productId: PRODUCT_ID, quantity: 2 }],
      payment: { mode: "upi" },
    });
    expect(toOrderBody(SHOP_ID, lines, values, { forPreview: false })).toMatchObject({
      note: "Pack separately",
      payment: { mode: "upi", reference: "412345678901" },
    });
  });
});

describe("CheckoutView", () => {
  it("shows the server's preview total, not the cart's estimate", async () => {
    // The shop's price changed since the item went into the cart (₹25.00 → ₹24.00).
    const { fetchMock } = await setup({
      routes: {
        "POST /orders/preview": () =>
          jsonResponse({
            data: makeOrderPreview({
              items: [makeOrderItem({ unitPricePaise: 2400, totalPaise: 4800 })],
              totals: { subtotalPaise: 4800, taxPaise: 864, grandTotalPaise: 5664 },
            }),
          }),
      },
    });

    expect(await screen.findByRole("button", { name: "Place order · ₹56.64" })).toBeEnabled();
    const aside = screen.getByRole("complementary", { name: "Order total" });
    expect(within(aside).getByText("₹48.00")).toBeInTheDocument();
    expect(within(aside).getByText("₹8.64")).toBeInTheDocument();
    expect(within(aside).getByText("₹56.64")).toBeInTheDocument();
    // The cart's estimate (2 × ₹25.00) is never shown once the server has priced the order.
    expect(screen.queryByText("₹50.00")).not.toBeInTheDocument();
    expect(screen.getByText(/₹24\.00 each, GST 18%/)).toBeInTheDocument();
    expect(sentJson(callsTo(fetchMock, "POST /orders/preview")[0])).toEqual({
      shopId: SHOP_ID,
      fulfilment: "pickup",
      items: [{ productId: PRODUCT_ID, quantity: 2 }],
      payment: { mode: "upi" },
    });
  });

  it("offers only the payment modes the shop accepts", async () => {
    await setup({
      options: makePaymentOptions({ acceptBankTransfer: false, bank: null }),
    });
    const group = await screen.findByRole("group", { name: "How will you pay?" });
    expect(within(group).getByRole("radio", { name: /UPI/ })).toBeChecked();
    expect(within(group).getByRole("radio", { name: /Cash/ })).toBeInTheDocument();
    expect(within(group).queryByRole("radio", { name: /Bank transfer/ })).not.toBeInTheDocument();
  });

  it("offers delivery only when the shop delivers, and then needs an address", async () => {
    const { user } = await setup({ shop: makeMarketShop({ offersDelivery: true }) });
    const group = await screen.findByRole("group", { name: "Pickup or delivery" });
    await user.click(within(group).getByRole("radio", { name: /Home delivery/ }));
    expect(await screen.findByText("Enter the delivery address to see the total.")).toBeVisible();
    expect(placeButton()).toBeDisabled();

    await user.type(screen.getByLabelText(/Delivery address/), "4 Station Road, Shivaji Nagar");
    expect(await screen.findByRole("button", { name: "Place order · ₹59.00" })).toBeEnabled();
  });

  it("builds the UPI QR and app link from the preview total, without an order number", async () => {
    await setup();
    const link = await screen.findByRole("link", { name: /Pay by UPI app/ });
    expect(link).toHaveAttribute(
      "href",
      "upi://pay?pa=sharma.store@okaxis&pn=Sharma%20General%20Store&am=59.00&cu=INR",
    );
    expect(link.getAttribute("href")).not.toContain("tn=");
    expect(
      screen.getByRole("img", { name: "UPI QR code to pay Sharma General Store" }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Copy UPI ID" })).toBeInTheDocument();
  });

  it("shows the shop's uploaded QR image when it has one", async () => {
    await setup({
      options: makePaymentOptions({
        hasQrImage: true,
        qrImageUrl: `/api/v1/marketplace/shops/${SHOP_ID}/payment-qr`,
      }),
    });
    const image = await screen.findByRole("img", { name: "UPI QR code for Sharma General Store" });
    expect(image).toHaveAttribute("src", `/api/v1/marketplace/shops/${SHOP_ID}/payment-qr`);
  });

  it("shows the bank details with copy buttons", async () => {
    const { user } = await setup();
    await user.click(await screen.findByRole("radio", { name: /Bank transfer/ }));
    expect(screen.getByText("123456789012")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy Account name" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy IFSC" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Copy Account number" }));
    expect(await navigator.clipboard.readText()).toBe("123456789012");
    expect(screen.getByLabelText(/Bank transfer reference/)).toBeInTheDocument();
  });

  it("reuses the Idempotency-Key when the same order is retried, then opens the order", async () => {
    const { fetchMock, user, cart } = await setup({
      routes: {
        "POST /orders": [
          errorResponse(503, "service_unavailable", "Try again."),
          jsonResponse({ data: makeOrder() }, { status: 201 }),
        ],
      },
    });
    await user.type(await screen.findByLabelText(/UPI transaction ID/), "412345678901");
    await user.click(await screen.findByRole("button", { name: "Place order · ₹59.00" }));
    expect(await screen.findByText(/temporarily unavailable/)).toBeInTheDocument();

    await user.click(placeButton());
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith(`/account/orders/${ORDER_ID}?placed=1`),
    );

    const [first, second] = callsTo(fetchMock, "POST /orders");
    const keyOf = (call: typeof first) => new Headers(call?.[1]?.headers).get("Idempotency-Key");
    expect(keyOf(first)).toBeTruthy();
    expect(keyOf(second)).toBe(keyOf(first));
    expect(sentJson(first)).toMatchObject({
      payment: { mode: "upi", reference: "412345678901" },
    });
    expect(cart.getState().lines).toEqual([]);
  });

  it("marks a line without enough stock and offers to fix it", async () => {
    const { fetchMock, user, cart } = await setup({
      cart: makeCart([
        { productId: PRODUCT_ID, name: "Parle-G Biscuits", quantity: 3 },
        { productId: SECOND_PRODUCT_ID, name: "Atta 5 kg", quantity: 1 },
      ]),
      routes: {
        "POST /orders/preview": (_url, init) => {
          const body = JSON.parse(String(init?.body)) as { items: { quantity: number }[] };
          if (body.items[0]?.quantity === 3) {
            return jsonResponse(
              {
                error: {
                  code: "insufficient_stock",
                  message: "Not enough stock.",
                  details: { productId: PRODUCT_ID, available: 1 },
                },
              },
              { status: 409 },
            );
          }
          return jsonResponse({
            data: makeOrderPreview({
              items: [makeOrderItem({ quantity: 1, totalPaise: 2500 })],
              totals: { subtotalPaise: 2500, taxPaise: 450, grandTotalPaise: 2950 },
            }),
          });
        },
      },
    });

    const alert = await screen.findByText("Only 1 available.");
    expect(alert.closest("li")).toHaveTextContent("Parle-G Biscuits");
    expect(placeButton()).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Change to 1 for Parle-G Biscuits" }));
    expect(cart.getState().lines.find((line) => line.productId === PRODUCT_ID)?.quantity).toBe(1);
    expect(await screen.findByRole("button", { name: "Place order · ₹29.50" })).toBeEnabled();
    expect(callsTo(fetchMock, "POST /orders/preview").length).toBeGreaterThanOrEqual(2);
  });

  it("marks an unavailable product and removes it on request", async () => {
    const { user, cart } = await setup({
      cart: makeCart([
        { productId: PRODUCT_ID, name: "Parle-G Biscuits", quantity: 1 },
        { productId: SECOND_PRODUCT_ID, name: "Atta 5 kg", quantity: 1 },
      ]),
      routes: {
        "POST /orders/preview": (_url, init) => {
          const body = JSON.parse(String(init?.body)) as { items: unknown[] };
          return body.items.length === 2
            ? jsonResponse(
                {
                  error: {
                    code: "product_unavailable",
                    message: "Unavailable.",
                    details: { productId: SECOND_PRODUCT_ID },
                  },
                },
                { status: 409 },
              )
            : jsonResponse({ data: makeOrderPreview() });
        },
      },
    });
    expect(await screen.findByText("No longer available online.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Remove item for Atta 5 kg" }));
    expect(cart.getState().lines.map((line) => line.productId)).toEqual([PRODUCT_ID]);
    expect(await screen.findByRole("button", { name: "Place order · ₹59.00" })).toBeEnabled();
  });

  it("explains when the customer works at the shop", async () => {
    await setup({
      routes: {
        "POST /orders/preview": () =>
          errorResponse(403, "cannot_order_own_shop", "You can't order from your own shop."),
      },
    });
    expect(await screen.findByText(/You work at this shop/)).toBeInTheDocument();
    expect(placeButton()).toBeDisabled();
  });
});
