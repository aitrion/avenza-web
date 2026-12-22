import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";

import { AccountShell } from "@/app/(customer)/account/_components/account-shell";
import { authKeys } from "@/features/auth/queries";
import { resetSessionModule, startSession } from "@/features/auth/session";
import { resetSessionStore } from "@/features/auth/session-store";
import { resetAuthBridge } from "@/lib/api";
import {
  callsTo,
  makeSession,
  makeUser,
  renderWithAppProviders,
  stubApi,
} from "@/test/auth-fixtures";
import { BILL_ID, makeBill, makeKhataAccount, makeKhataEntry } from "@/test/billing-fixtures";
import {
  makeMyBillSummary,
  makeMyKhata,
  makeOrder,
  makePaymentOptions,
  OTHER_SHOP_ID,
} from "@/test/marketplace-fixtures";
import { navigationState, resetNavigationMock } from "@/test/next-navigation";
import { jsonResponse, makeTestQueryClient } from "@/test/render";
import { pageMeta, SHOP_ID } from "@/test/shop-fixtures";

import { AccountOverview } from "./components/account-overview";
import { MyBillView } from "./components/my-bill-view";
import { MyBillsList } from "./components/my-bills";
import { MyKhataOverview, MyShopKhata } from "./components/my-khata";
import { myBillSchema, myBillSummarySchema, myKhataSchema } from "./schemas";

vi.mock("next/navigation", () => import("@/test/next-navigation"));

async function renderSignedIn(ui: ReactElement, routes: Parameters<typeof stubApi>[0]) {
  const user = makeUser();
  startSession(makeSession({ user }));
  const queryClient = makeTestQueryClient();
  queryClient.setQueryData(authKeys.me(), user);
  queryClient.setQueryData(authKeys.memberships(), []);
  const fetchMock = stubApi(routes);
  await act(async () => {
    renderWithAppProviders(ui, { queryClient });
  });
  return { fetchMock, user: userEvent.setup() };
}

beforeEach(() => {
  resetNavigationMock();
  resetSessionStore();
  resetSessionModule();
  resetAuthBridge();
});

describe("account schemas", () => {
  it("parse the contract fixtures", () => {
    expect(myBillSummarySchema.parse(makeMyBillSummary()).shopName).toBe("Sharma General Store");
    expect(myKhataSchema.parse(makeMyKhata()).shops).toHaveLength(2);
    const bill = myBillSchema.parse({ ...makeBill(), shopName: "Sharma General Store" });
    expect(bill.shopId).toBeNull();
    expect(myBillSchema.parse({ ...makeBill(), shopName: "X", shopId: SHOP_ID }).shopId).toBe(
      SHOP_ID,
    );
  });
});

describe("AccountOverview", () => {
  it("greets the customer and shows khata due, open orders and recent bills", async () => {
    await renderSignedIn(<AccountOverview />, {
      "GET /me/khata": () => jsonResponse({ data: makeMyKhata() }),
      "GET /me/bills": () => jsonResponse({ data: [makeMyBillSummary()], meta: pageMeta(1) }),
      "GET /orders": () =>
        jsonResponse({
          data: [
            makeOrder(),
            makeOrder({
              id: "665f1c2a9b1e8a00e0e0e0e1",
              orderNumber: "ORD-000040",
              status: "completed",
            }),
          ],
          meta: pageMeta(2),
        }),
    });
    expect(screen.getByRole("heading", { name: "Namaste, Asha" })).toBeInTheDocument();
    expect(await screen.findByText("₹1,200.00")).toBeInTheDocument();
    expect(screen.getByText("At 1 shop")).toBeInTheDocument();

    const open = await screen.findByRole("list", { name: "Open orders" });
    expect(within(open).getAllByRole("link")).toHaveLength(1);
    expect(within(open).getByRole("link")).toHaveAccessibleName(/ORD-000042/);

    const bills = screen.getByRole("list", { name: "Recent bills" });
    expect(within(bills).getByRole("link")).toHaveAttribute("href", `/account/bills/${BILL_ID}`);

    const links = screen.getByRole("region", { name: "Quick links" });
    expect(within(links).getByRole("link", { name: /Khata/ })).toHaveAttribute(
      "href",
      "/account/khata",
    );
  });
});

describe("MyBillsList", () => {
  it("lists bills from every shop and filters by shop", async () => {
    const { fetchMock, user } = await renderSignedIn(<MyBillsList />, {
      "GET /me/khata": () => jsonResponse({ data: makeMyKhata() }),
      "GET /me/bills": () =>
        jsonResponse({
          data: [
            makeMyBillSummary({
              payment: { method: "cash", paidPaise: 3000, duePaise: 2000, status: "partial" },
            }),
          ],
          meta: pageMeta(1),
        }),
    });
    const card = await screen.findByRole("link", { name: /Bill INV\/2026-27\/00042 from Sharma/ });
    expect(card).toHaveTextContent("₹20.00 due");
    expect(card).toHaveTextContent("Partly paid");

    await user.selectOptions(await screen.findByLabelText("Shop"), "Gupta Stores");
    await waitFor(() =>
      expect(String(callsTo(fetchMock, "GET /me/bills").at(-1)?.[0])).toContain(
        `shopId=${OTHER_SHOP_ID}`,
      ),
    );
  });

  it("explains how bills reach the account when there are none", async () => {
    await renderSignedIn(<MyBillsList />, {
      "GET /me/khata": () => jsonResponse({ data: makeMyKhata({ shops: [] }) }),
      "GET /me/bills": () => jsonResponse({ data: [], meta: pageMeta(0) }),
    });
    expect(await screen.findByText("No bills yet")).toBeInTheDocument();
    expect(screen.queryByLabelText("Shop")).not.toBeInTheDocument();
  });
});

describe("MyBillView", () => {
  it("shows the read-only invoice with print and PDF, and the shop's UPI for a due", async () => {
    const { fetchMock } = await renderSignedIn(<MyBillView billId={BILL_ID} />, {
      [`GET /me/bills/${BILL_ID}`]: () =>
        jsonResponse({
          data: {
            ...makeBill({
              payment: {
                method: "cash",
                paidPaise: 3000,
                duePaise: 2000,
                status: "partial",
                reference: null,
              },
            }),
            shopName: "Sharma General Store",
            shopId: SHOP_ID,
          },
        }),
      [`GET /marketplace/shops/${SHOP_ID}/payment-options`]: () =>
        jsonResponse({ data: makePaymentOptions() }),
    });
    expect(
      await screen.findByRole("article", { name: "Invoice INV/2026-27/00042" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Print" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Download PDF" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /WhatsApp/ })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Record payment|Cancel bill/ }),
    ).not.toBeInTheDocument();
    expect(
      await screen.findByRole("img", { name: /UPI QR code to pay ₹20.00 to Sharma General Store/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See your khata" })).toHaveAttribute(
      "href",
      `/account/khata/${SHOP_ID}`,
    );
    expect(callsTo(fetchMock, `GET /marketplace/shops/${SHOP_ID}/payment-options`)).toHaveLength(1);
  });

  it("asks for no payment details for a paid bill", async () => {
    const { fetchMock } = await renderSignedIn(<MyBillView billId={BILL_ID} />, {
      [`GET /me/bills/${BILL_ID}`]: () =>
        jsonResponse({
          data: { ...makeBill(), shopName: "Sharma General Store", shopId: SHOP_ID },
        }),
    });
    await screen.findByRole("article", { name: "Invoice INV/2026-27/00042" });
    expect(callsTo(fetchMock, `GET /marketplace/shops/${SHOP_ID}/payment-options`)).toHaveLength(0);
  });
});

describe("customer khata", () => {
  it("shows the total due and each shop's balance in words", async () => {
    await renderSignedIn(<MyKhataOverview />, {
      "GET /me/khata": () => jsonResponse({ data: makeMyKhata() }),
    });
    expect(await screen.findByTestId("khata-total")).toHaveTextContent("₹1,200.00");
    const list = screen.getByRole("list", { name: "Khata by shop" });
    const links = within(list).getAllByRole("link");
    expect(links[0]).toHaveAccessibleName("Sharma General Store: ₹1,200.00 due");
    expect(links[0]).toHaveAttribute("href", `/account/khata/${SHOP_ID}`);
    expect(links[1]).toHaveAccessibleName("Gupta Stores: All paid up");
  });

  it("shows one shop's ledger read-only, with invoices linking to the customer's bills", async () => {
    await renderSignedIn(<MyShopKhata shopId={SHOP_ID} />, {
      "GET /me/khata": () => jsonResponse({ data: makeMyKhata() }),
      [`GET /me/khata/${SHOP_ID}`]: () =>
        jsonResponse({
          data: {
            account: makeKhataAccount(),
            entries: [
              makeKhataEntry(),
              makeKhataEntry({
                id: "665f1c2a9b1e8a0000000002",
                type: "debit",
                amountPaise: 170000,
                method: null,
                billId: BILL_ID,
                invoiceNumber: "INV/2026-27/00042",
                balanceAfterPaise: 170000,
                entryDate: "2026-12-19",
              }),
            ],
          },
          meta: pageMeta(2),
        }),
    });
    expect(
      await screen.findByRole("heading", { name: "Sharma General Store" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("khata-balance")).toHaveTextContent("₹1,200.00");
    expect(screen.getByRole("link", { name: "INV/2026-27/00042" })).toHaveAttribute(
      "href",
      `/account/bills/${BILL_ID}`,
    );
    expect(screen.getAllByTestId("khata-row")).toHaveLength(2);
    expect(
      screen.queryByRole("button", { name: /Record payment|Add credit|Reverse/ }),
    ).not.toBeInTheDocument();
  });
});

describe("AccountShell", () => {
  it("links orders, bills, khata and profile, with nothing marked Soon", async () => {
    navigationState.pathname = "/account/orders";
    const user = makeUser();
    startSession(makeSession({ user }));
    const queryClient = makeTestQueryClient();
    queryClient.setQueryData(authKeys.me(), user);
    stubApi({});
    renderWithAppProviders(
      <AccountShell>
        <p>page</p>
      </AccountShell>,
      { queryClient },
    );
    const [nav] = screen.getAllByRole("navigation", { name: "Account" });
    if (!nav) throw new Error("no account navigation");
    expect(within(nav).getByRole("link", { name: "My orders" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(nav).getByRole("link", { name: "Bills" })).toHaveAttribute(
      "href",
      "/account/bills",
    );
    expect(within(nav).getByRole("link", { name: "Khata" })).toHaveAttribute(
      "href",
      "/account/khata",
    );
    expect(within(nav).getByRole("link", { name: "Profile" })).toHaveAttribute(
      "href",
      "/account/profile",
    );
    expect(screen.queryByText("Soon")).not.toBeInTheDocument();
  });
});
