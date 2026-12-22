import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { authKeys } from "@/features/auth/queries";
import { resetSessionModule, startSession } from "@/features/auth/session";
import { resetSessionStore } from "@/features/auth/session-store";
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
import { BILL_ID } from "@/test/billing-fixtures";
import { makeOrder, ORDER_ID } from "@/test/marketplace-fixtures";
import { navigationState, resetNavigationMock } from "@/test/next-navigation";
import { jsonResponse, makeTestQueryClient } from "@/test/render";
import { pageMeta, SHOP_ID } from "@/test/shop-fixtures";

import { orderCountsSchema, shopOrderActions, type Order } from "../schemas";
import { ShopOrdersPage } from "./shop-orders-page";

vi.mock("next/navigation", () => import("@/test/next-navigation"));

const BASE = `/shops/${SHOP_ID}/orders`;
const ORDER = `${BASE}/${ORDER_ID}`;
const MANAGE = ["shop.view", "order.view", "order.manage"];
const VIEW = ["shop.view", "order.view"];
const COUNTS = {
  placed: 2,
  accepted: 1,
  preparing: 0,
  ready: 1,
  completed: 9,
  rejected: 0,
  cancelled: 1,
};

function setup(
  permissions: string[],
  orders: Order[] = [makeOrder()],
  routes: Parameters<typeof stubApi>[0] = {},
) {
  startSession(makeSession());
  const queryClient = makeTestQueryClient();
  const membership = makeMembership({ shopId: SHOP_ID, permissions });
  queryClient.setQueryData(authKeys.memberships(), [membership]);
  const fetchMock = stubApi({
    "GET /me/memberships": () => jsonResponse({ data: [membership] }),
    [`GET ${BASE}`]: () =>
      jsonResponse({ data: orders, meta: pageMeta(orders.length), counts: COUNTS }),
    ...routes,
  });
  renderWithAppProviders(<ShopOrdersPage shopId={SHOP_ID} />, { queryClient });
  return { fetchMock, user: userEvent.setup() };
}

function card(orderNumber = "ORD-000042") {
  return screen.getByRole("listitem", { name: new RegExp(orderNumber) });
}

/** Clicks a button in a confirm dialog and waits for the request. */
async function confirmIn(user: ReturnType<typeof userEvent.setup>, name: string) {
  const dialog = await screen.findByRole("alertdialog");
  await user.click(within(dialog).getByRole("button", { name }));
  return dialog;
}

beforeEach(() => {
  resetNavigationMock();
  resetSessionStore();
  resetSessionModule();
  resetAuthBridge();
  navigationState.params = { shopId: SHOP_ID };
  navigationState.pathname = `/business/${SHOP_ID}/orders`;
});

describe("shopOrderActions", () => {
  const order = (status: string, payment: Partial<Order["payment"]> = {}) => ({
    status,
    payment: { ...makeOrder().payment, ...payment },
  });

  it("follows the order state machine and needs order.manage", () => {
    expect(shopOrderActions(order("placed", { mode: "cash" }), true)).toEqual(["accept", "reject"]);
    expect(shopOrderActions(order("accepted", { mode: "cash" }), true)).toEqual([
      "preparing",
      "cancel",
    ]);
    expect(shopOrderActions(order("preparing", { mode: "cash" }), true)).toEqual([
      "ready",
      "cancel",
    ]);
    expect(shopOrderActions(order("ready", { mode: "cash" }), true)).toEqual([
      "complete",
      "cancel",
    ]);
    expect(shopOrderActions(order("completed"), true)).toEqual([]);
    expect(shopOrderActions(order("placed"), false)).toEqual([]);
  });

  it("offers payment confirmation for unpaid UPI and bank orders only", () => {
    expect(shopOrderActions(order("accepted"), true)).toContain("confirm-payment");
    expect(shopOrderActions(order("accepted"), true)).not.toContain("payment-not-received");
    expect(shopOrderActions(order("accepted", { status: "awaiting_confirmation" }), true)).toEqual([
      "preparing",
      "cancel",
      "confirm-payment",
      "payment-not-received",
    ]);
    expect(shopOrderActions(order("accepted", { status: "paid" }), true)).not.toContain(
      "confirm-payment",
    );
    expect(shopOrderActions(order("accepted", { mode: "cash" }), true)).not.toContain(
      "confirm-payment",
    );
  });

  it("parses the counts, defaulting missing ones to zero", () => {
    expect(orderCountsSchema.parse({ placed: 3 })).toMatchObject({ placed: 3, ready: 0 });
  });
});

describe("ShopOrdersPage", () => {
  it("tells a member without order.view they can't see orders", async () => {
    const { fetchMock } = setup(["shop.view", "bill.create"]);
    expect(await screen.findByText("You can't see this shop's online orders")).toBeInTheDocument();
    expect(callsTo(fetchMock, `GET ${BASE}`)).toHaveLength(0);
  });

  it("shows status tabs with the server's counts and searches by order or customer", async () => {
    const { fetchMock, user } = setup(VIEW);
    await screen.findByRole("listitem", { name: /ORD-000042/ });
    const tabs = screen.getByRole("group", { name: "Filter orders by status" });
    expect(within(tabs).getByRole("button", { name: /^New\s*2 orders$/ })).toBeInTheDocument();
    expect(within(tabs).getByRole("button", { name: /^Ready\s*1 orders$/ })).toBeInTheDocument();

    await user.click(within(tabs).getByRole("button", { name: /^Ready/ }));
    await waitFor(() =>
      expect(String(callsTo(fetchMock, `GET ${BASE}`).at(-1)?.[0])).toContain("status=ready"),
    );

    await user.type(screen.getByLabelText("Search by order number or customer"), "Asha");
    await user.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() =>
      expect(String(callsTo(fetchMock, `GET ${BASE}`).at(-1)?.[0])).toContain("q=Asha"),
    );
  });

  it("shows the customer, fulfilment, totals and payment reference on the card", async () => {
    setup(VIEW, [
      makeOrder({
        fulfilment: "delivery",
        deliveryAddress: "4 Station Road, Shivaji Nagar",
        note: "Ring the bell",
        payment: {
          ...makeOrder().payment,
          status: "awaiting_confirmation",
          reference: "412345678901",
        },
      }),
    ]);
    const item = await screen.findByRole("listitem", { name: /ORD-000042/ });
    expect(item).toHaveTextContent("Asha Verma");
    expect(item).toHaveTextContent("Home delivery");
    expect(item).toHaveTextContent("4 Station Road, Shivaji Nagar");
    expect(item).toHaveTextContent("Ring the bell");
    expect(within(item).getByTestId("order-payment-summary")).toHaveTextContent(
      "UPI · awaiting confirmation · UTR 41234567…",
    );
    expect(item).toHaveTextContent("₹59.00");
  });

  it("gives a view-only member no actions", async () => {
    setup(VIEW);
    await screen.findByRole("listitem", { name: /ORD-000042/ });
    expect(screen.queryByRole("group", { name: /Actions for/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Accept" })).not.toBeInTheDocument();
  });

  it("accepts a new order in one tap", async () => {
    const { fetchMock, user } = setup(MANAGE, [makeOrder()], {
      [`POST ${ORDER}/accept`]: () => jsonResponse({ data: makeOrder({ status: "accepted" }) }),
    });
    await screen.findByRole("listitem", { name: /ORD-000042/ });
    const actions = within(card()).getByRole("group", { name: "Actions for ORD-000042" });
    expect(
      within(actions)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["Accept", "Confirm payment", "Reject"]);
    await user.click(within(actions).getByRole("button", { name: "Accept" }));
    await waitFor(() => expect(callsTo(fetchMock, `POST ${ORDER}/accept`)).toHaveLength(1));
    expect(sentJson(callsTo(fetchMock, `POST ${ORDER}/accept`)[0])).toEqual({});
    expect(await screen.findByText("Order ORD-000042 accepted.")).toBeInTheDocument();
  });

  it("explains when the order changed before the action arrived", async () => {
    const { user } = setup(MANAGE, [makeOrder()], {
      [`POST ${ORDER}/accept`]: () =>
        errorResponse(409, "invalid_state_transition", "Order is cancelled."),
    });
    await screen.findByRole("listitem", { name: /ORD-000042/ });
    await user.click(within(card()).getByRole("button", { name: "Accept" }));
    expect(await screen.findByText(/This order changed in the meantime/)).toBeInTheDocument();
  });

  it("rejects with a reason", async () => {
    const { fetchMock, user } = setup(MANAGE, [makeOrder()], {
      [`POST ${ORDER}/reject`]: () => jsonResponse({ data: makeOrder({ status: "rejected" }) }),
    });
    await screen.findByRole("listitem", { name: /ORD-000042/ });
    await user.click(within(card()).getByRole("button", { name: "Reject" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Reject order" }));
    expect(await within(dialog).findByText(/Give a short reason/)).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText(/Reason for the customer/), "Out of stock today");
    await user.click(within(dialog).getByRole("button", { name: "Reject order" }));
    await waitFor(() => expect(callsTo(fetchMock, `POST ${ORDER}/reject`)).toHaveLength(1));
    expect(sentJson(callsTo(fetchMock, `POST ${ORDER}/reject`)[0])).toEqual({
      reason: "Out of stock today",
    });
  });

  it("confirms a UPI payment as upi and a bank transfer as other", async () => {
    const bankId = "665f1c2a9b1e8a00e0e0e0e1";
    const { fetchMock, user } = setup(
      MANAGE,
      [
        makeOrder({ status: "accepted" }),
        makeOrder({
          id: bankId,
          orderNumber: "ORD-000043",
          status: "accepted",
          payment: { ...makeOrder().payment, mode: "bank_transfer", reference: "UTR998877" },
        }),
      ],
      {
        [`POST ${ORDER}/confirm-payment`]: () =>
          jsonResponse({
            data: makeOrder({
              status: "accepted",
              payment: { ...makeOrder().payment, status: "paid" },
            }),
          }),
        [`POST ${BASE}/${bankId}/confirm-payment`]: () =>
          jsonResponse({ data: makeOrder({ id: bankId, status: "accepted" }) }),
      },
    );
    await screen.findByRole("listitem", { name: /ORD-000042/ });

    await user.click(within(card()).getByRole("button", { name: "Confirm payment" }));
    await confirmIn(user, "Confirm payment");
    await waitFor(() =>
      expect(callsTo(fetchMock, `POST ${ORDER}/confirm-payment`)).toHaveLength(1),
    );
    expect(sentJson(callsTo(fetchMock, `POST ${ORDER}/confirm-payment`)[0])).toEqual({
      method: "upi",
    });
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());

    await user.click(within(card("ORD-000043")).getByRole("button", { name: "Confirm payment" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("reached your bank account with reference UTR998877");
    await user.click(within(dialog).getByRole("button", { name: "Confirm payment" }));
    await waitFor(() =>
      expect(callsTo(fetchMock, `POST ${BASE}/${bankId}/confirm-payment`)).toHaveLength(1),
    );
    expect(sentJson(callsTo(fetchMock, `POST ${BASE}/${bankId}/confirm-payment`)[0])).toEqual({
      method: "other",
    });
  });

  it("sends a note when the payment didn't arrive", async () => {
    const { fetchMock, user } = setup(
      MANAGE,
      [
        makeOrder({
          status: "accepted",
          payment: { ...makeOrder().payment, status: "awaiting_confirmation", reference: "41234" },
        }),
      ],
      {
        [`POST ${ORDER}/payment-not-received`]: () =>
          jsonResponse({ data: makeOrder({ status: "accepted" }) }),
      },
    );
    await screen.findByRole("listitem", { name: /ORD-000042/ });
    await user.click(within(card()).getByRole("button", { name: "Payment not received" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.type(
      within(dialog).getByLabelText(/Note for the customer/),
      "No payment with this UTR",
    );
    await user.click(within(dialog).getByRole("button", { name: "Send to the customer" }));
    await waitFor(() =>
      expect(callsTo(fetchMock, `POST ${ORDER}/payment-not-received`)).toHaveLength(1),
    );
    expect(sentJson(callsTo(fetchMock, `POST ${ORDER}/payment-not-received`)[0])).toEqual({
      note: "No payment with this UTR",
    });
  });

  it("completes an unpaid order with the method and amount, showing the due for khata", async () => {
    const { fetchMock, user } = setup(
      MANAGE,
      [makeOrder({ status: "ready", payment: { ...makeOrder().payment, mode: "cash" } })],
      {
        [`POST ${ORDER}/complete`]: () =>
          jsonResponse({ data: makeOrder({ status: "completed", billId: BILL_ID }) }),
      },
    );
    await screen.findByRole("listitem", { name: /ORD-000042/ });
    await user.click(within(card()).getByRole("button", { name: "Complete" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByLabelText("Payment method")).toHaveValue("cash");
    const amount = within(dialog).getByLabelText(/Amount received/);
    expect(amount).toHaveValue("59");
    expect(dialog).toHaveTextContent("Paid in full: nothing goes to khata.");

    await user.clear(amount);
    await user.type(amount, "30");
    expect(dialog).toHaveTextContent("About ₹29.00 goes to Asha Verma's khata");

    await user.clear(amount);
    await user.type(amount, "80");
    await user.click(within(dialog).getByRole("button", { name: "Complete and create bill" }));
    expect(
      await within(dialog).findByText(/can't be more than the order total/),
    ).toBeInTheDocument();

    await user.clear(amount);
    await user.type(amount, "30");
    await user.selectOptions(within(dialog).getByLabelText("Payment method"), "upi");
    await user.click(within(dialog).getByRole("button", { name: "Complete and create bill" }));
    await waitFor(() => expect(callsTo(fetchMock, `POST ${ORDER}/complete`)).toHaveLength(1));
    expect(sentJson(callsTo(fetchMock, `POST ${ORDER}/complete`)[0])).toEqual({
      paymentMethod: "upi",
      paidPaise: 3000,
    });
    expect(
      await screen.findByText("Order ORD-000042 completed. Bill created."),
    ).toBeInTheDocument();
  });

  it("completes an already-paid order without asking for payment", async () => {
    const { fetchMock, user } = setup(
      MANAGE,
      [
        makeOrder({
          status: "ready",
          payment: { ...makeOrder().payment, status: "paid", method: "upi" },
        }),
      ],
      {
        [`POST ${ORDER}/complete`]: () =>
          jsonResponse({ data: makeOrder({ status: "completed", billId: BILL_ID }) }),
      },
    );
    await screen.findByRole("listitem", { name: /ORD-000042/ });
    expect(
      within(card()).queryByRole("button", { name: "Confirm payment" }),
    ).not.toBeInTheDocument();
    await user.click(within(card()).getByRole("button", { name: "Complete" }));
    const dialog = await confirmIn(user, "Complete and create bill");
    expect(within(dialog).queryByLabelText(/Amount received/)).not.toBeInTheDocument();
    await waitFor(() => expect(callsTo(fetchMock, `POST ${ORDER}/complete`)).toHaveLength(1));
    expect(sentJson(callsTo(fetchMock, `POST ${ORDER}/complete`)[0])).toEqual({});
  });

  it("links a completed order to its bill", async () => {
    setup(MANAGE, [
      makeOrder({
        status: "completed",
        billId: BILL_ID,
        payment: { ...makeOrder().payment, status: "paid", method: "upi" },
      }),
    ]);
    await screen.findByRole("listitem", { name: /ORD-000042/ });
    expect(within(card()).getByRole("link", { name: "View bill" })).toHaveAttribute(
      "href",
      `/business/${SHOP_ID}/bills/${BILL_ID}`,
    );
    expect(within(card()).queryByRole("group", { name: /Actions for/ })).not.toBeInTheDocument();
  });
});
