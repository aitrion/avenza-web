import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { resetSessionModule, startSession } from "@/features/auth/session";
import { resetSessionStore } from "@/features/auth/session-store";
import { resetAuthBridge } from "@/lib/api";
import {
  callsTo,
  errorResponse,
  makeSession,
  renderWithAppProviders,
  sentJson,
  stubApi,
} from "@/test/auth-fixtures";
import { BILL_ID } from "@/test/billing-fixtures";
import { makeOrder, makePaymentOptions, ORDER_ID } from "@/test/marketplace-fixtures";
import { navigationState, resetNavigationMock } from "@/test/next-navigation";
import { jsonResponse, makeTestQueryClient } from "@/test/render";
import { pageMeta, SHOP_ID } from "@/test/shop-fixtures";

import type { Order } from "../schemas";
import { MyOrderView } from "./my-order-view";
import { MyOrdersList } from "./my-orders-list";

vi.mock("next/navigation", () => import("@/test/next-navigation"));

const ORDER = `/orders/${ORDER_ID}`;
const OPTIONS = `/marketplace/shops/${SHOP_ID}/payment-options`;

async function renderOrder(order: Order, routes: Parameters<typeof stubApi>[0] = {}) {
  startSession(makeSession());
  const fetchMock = stubApi({
    [`GET ${ORDER}`]: () => jsonResponse({ data: order }),
    [`GET ${OPTIONS}`]: () => jsonResponse({ data: makePaymentOptions() }),
    ...routes,
  });
  await act(async () => {
    renderWithAppProviders(<MyOrderView orderId={ORDER_ID} />, {
      queryClient: makeTestQueryClient(),
    });
  });
  await screen.findByRole("heading", { name: `Order ${order.orderNumber}` });
  return { fetchMock, user: userEvent.setup() };
}

beforeEach(() => {
  resetNavigationMock();
  resetSessionStore();
  resetSessionModule();
  resetAuthBridge();
});

describe("MyOrderView", () => {
  it("shows the timeline from statusHistory and the steps still to come", async () => {
    await renderOrder(
      makeOrder({
        status: "accepted",
        statusHistory: [
          { status: "accepted", at: "2026-12-21T05:10:00Z", byName: "Ravi Sharma", note: null },
          { status: "placed", at: "2026-12-21T05:00:00Z", byName: null, note: null },
        ],
      }),
    );
    const steps = within(screen.getByRole("list", { name: "Order progress" })).getAllByRole(
      "listitem",
    );
    expect(steps.map((step) => step.querySelector("p")?.textContent)).toEqual([
      "Placed",
      "Accepted",
      "Preparing",
      "Ready",
      "Completed",
    ]);
    expect(steps[1]).toHaveTextContent("by Ravi Sharma");
    expect(steps[2]).toHaveTextContent("Not yet");
  });

  it("thanks the customer right after placing", async () => {
    navigationState.search = "placed=1";
    await renderOrder(makeOrder());
    expect(screen.getByText("Order placed").closest("[role=status]")).toHaveTextContent(
      /will confirm it soon/,
    );
  });

  it("shows the UPI QR with the order number as the note, and sends a reference", async () => {
    const { fetchMock, user } = await renderOrder(makeOrder(), {
      [`POST ${ORDER}/payment-reference`]: () =>
        jsonResponse({
          data: makeOrder({
            payment: {
              ...makeOrder().payment,
              status: "awaiting_confirmation",
              reference: "412345678901",
            },
          }),
        }),
    });

    const link = await screen.findByRole("link", { name: /Pay by UPI app/ });
    expect(link).toHaveAttribute(
      "href",
      "upi://pay?pa=sharma.store@okaxis&pn=Sharma%20General%20Store&am=59.00&cu=INR&tn=ORD-000042",
    );
    expect(screen.getByText("Not paid yet")).toBeInTheDocument();

    await user.type(screen.getByLabelText("UPI transaction ID / UTR"), "412345678901");
    await user.click(screen.getByRole("button", { name: "Send to the shop" }));

    await waitFor(() =>
      expect(callsTo(fetchMock, `POST ${ORDER}/payment-reference`)).toHaveLength(1),
    );
    expect(sentJson(callsTo(fetchMock, `POST ${ORDER}/payment-reference`)[0])).toEqual({
      reference: "412345678901",
    });
    expect(await screen.findByText("Awaiting confirmation")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Update reference" })).toBeInTheDocument();
  });

  it("validates the reference length", async () => {
    const { fetchMock, user } = await renderOrder(makeOrder());
    await user.type(await screen.findByLabelText("UPI transaction ID / UTR"), "12");
    await user.click(screen.getByRole("button", { name: "Send to the shop" }));
    expect(await screen.findByText(/at least 4 characters/)).toBeInTheDocument();
    expect(callsTo(fetchMock, `POST ${ORDER}/payment-reference`)).toHaveLength(0);
  });

  it("shows the bank details with the order number for a bank transfer", async () => {
    await renderOrder(makeOrder({ payment: { ...makeOrder().payment, mode: "bank_transfer" } }));
    expect(await screen.findByText("123456789012")).toBeInTheDocument();
    expect(screen.getByText(/write ORD-000042 in the remarks/)).toBeInTheDocument();
    expect(screen.getByLabelText("Bank transfer reference (UTR)")).toBeInTheDocument();
  });

  it("hides how to pay once the shop has confirmed the payment", async () => {
    const { fetchMock } = await renderOrder(
      makeOrder({
        status: "ready",
        payment: {
          ...makeOrder().payment,
          status: "paid",
          reference: "412345678901",
          method: "upi",
          confirmedByName: "Ravi Sharma",
          confirmedAt: "2026-12-21T06:00:00Z",
        },
      }),
    );
    expect(screen.getByText(/Confirmed by Ravi Sharma/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Pay by UPI app/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("form", { name: "Payment reference" })).not.toBeInTheDocument();
    expect(callsTo(fetchMock, `GET ${OPTIONS}`)).toHaveLength(0);
  });

  it("lets the customer cancel with a reason while the order is placed", async () => {
    const { fetchMock, user } = await renderOrder(makeOrder(), {
      [`POST ${ORDER}/cancel`]: () =>
        jsonResponse({
          data: makeOrder({
            status: "cancelled",
            statusHistory: [
              { status: "placed", at: "2026-12-21T05:00:00Z", byName: null, note: null },
              {
                status: "cancelled",
                at: "2026-12-21T05:05:00Z",
                byName: "Asha Verma",
                note: "Ordered by mistake",
              },
            ],
          }),
        }),
    });
    await user.click(screen.getByRole("button", { name: "Cancel order" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.type(within(dialog).getByLabelText(/Reason/), "Ordered by mistake");
    await user.click(within(dialog).getByRole("button", { name: "Cancel order" }));

    await waitFor(() => expect(callsTo(fetchMock, `POST ${ORDER}/cancel`)).toHaveLength(1));
    expect(sentJson(callsTo(fetchMock, `POST ${ORDER}/cancel`)[0])).toEqual({
      reason: "Ordered by mistake",
    });
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Cancel order" })).not.toBeInTheDocument(),
    );
    expect(screen.getAllByText("Cancelled").length).toBeGreaterThan(0);
  });

  it("explains when the shop accepted the order before the cancel arrived", async () => {
    const { user } = await renderOrder(makeOrder(), {
      [`POST ${ORDER}/cancel`]: () =>
        errorResponse(409, "invalid_state_transition", "Order can't be cancelled."),
    });
    await user.click(screen.getByRole("button", { name: "Cancel order" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.type(within(dialog).getByLabelText(/Reason/), "Changed my mind");
    await user.click(within(dialog).getByRole("button", { name: "Cancel order" }));
    expect(await within(dialog).findByText(/already accepted this order/)).toBeInTheDocument();
  });

  it("offers no cancel once the shop has accepted, and links the bill when completed", async () => {
    await renderOrder(
      makeOrder({
        status: "completed",
        billId: BILL_ID,
        payment: { ...makeOrder().payment, mode: "cash", status: "paid", method: "cash" },
      }),
    );
    expect(screen.queryByRole("button", { name: "Cancel order" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View bill" })).toHaveAttribute(
      "href",
      `/account/bills/${BILL_ID}`,
    );
  });

  it("keeps polling an open order", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const { fetchMock } = await renderOrder(makeOrder());
      expect(callsTo(fetchMock, `GET ${ORDER}`)).toHaveLength(1);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(30_000);
      });
      await waitFor(() => expect(callsTo(fetchMock, `GET ${ORDER}`)).toHaveLength(2));
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("MyOrdersList", () => {
  it("lists orders with status and payment, and filters by status", async () => {
    startSession(makeSession());
    const fetchMock = stubApi({
      "GET /orders": () =>
        jsonResponse({
          data: [
            makeOrder(),
            makeOrder({
              id: "665f1c2a9b1e8a00e0e0e0e1",
              orderNumber: "ORD-000041",
              status: "completed",
            }),
          ],
          meta: pageMeta(2),
        }),
    });
    const user = userEvent.setup();
    await act(async () => {
      renderWithAppProviders(<MyOrdersList />);
    });
    const list = await screen.findByRole("list", { name: "Orders" });
    const cards = within(list).getAllByRole("link");
    expect(cards[0]).toHaveAccessibleName(
      /Order ORD-000042 from Sharma General Store, Placed, ₹59.00/,
    );
    expect(cards[0]).toHaveAttribute("href", `/account/orders/${ORDER_ID}`);

    await user.click(screen.getByRole("button", { name: "Completed" }));
    await waitFor(() => {
      const last = callsTo(fetchMock, "GET /orders").at(-1);
      expect(String(last?.[0])).toContain("status=completed");
    });
  });

  it("shows an empty state with a way to find shops", async () => {
    startSession(makeSession());
    stubApi({ "GET /orders": () => jsonResponse({ data: [], meta: pageMeta(0) }) });
    await act(async () => {
      renderWithAppProviders(<MyOrdersList />);
    });
    expect(await screen.findByText("No orders yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Find shops" })).toHaveAttribute("href", "/shops");
  });
});
