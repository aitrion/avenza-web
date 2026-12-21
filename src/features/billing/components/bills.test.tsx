import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";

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
import {
  BILL_ID,
  EMPLOYEE_BILLING_PERMISSIONS,
  EMPLOYEE_USER_ID,
  makeBill,
  makeBillSummary,
  makeShopCustomer,
  OWNER_BILLING_PERMISSIONS,
} from "@/test/billing-fixtures";
import { navigationState, resetNavigationMock } from "@/test/next-navigation";
import { jsonResponse, makeTestQueryClient } from "@/test/render";
import { makeShop, pageMeta, SHOP_ID } from "@/test/shop-fixtures";

import { BillView } from "./bill-view";
import { BillsList } from "./bills-list";
import { CancelBillDialog } from "./cancel-bill-dialog";

vi.mock("next/navigation", () => import("@/test/next-navigation"));

const BASE = `/shops/${SHOP_ID}`;
const SUMMARY = { count: 12, grandTotalPaise: 1234500, paidPaise: 1000000, duePaise: 234500 };

function setup(
  ui: ReactElement,
  permissions: string[],
  routes: Parameters<typeof stubApi>[0] = {},
) {
  startSession(makeSession());
  const queryClient = makeTestQueryClient();
  const membership = makeMembership({ shopId: SHOP_ID, permissions });
  queryClient.setQueryData(authKeys.memberships(), [membership]);
  const fetchMock = stubApi({
    "GET /me/memberships": () => jsonResponse({ data: [membership] }),
    [`GET ${BASE}/bills`]: () =>
      jsonResponse({ data: [makeBillSummary()], meta: pageMeta(1), summary: SUMMARY }),
    [`GET ${BASE}/employees`]: () =>
      jsonResponse({
        data: [
          {
            membershipId: "m1",
            userId: EMPLOYEE_USER_ID,
            name: "Ravi Sharma",
            email: "ravi@example.com",
            phone: null,
            role: "employee",
            status: "active",
            permissions: [],
            overrides: { grant: [], revoke: [] },
            invitedAt: "2026-01-01T00:00:00Z",
            joinedAt: "2026-01-02T00:00:00Z",
          },
        ],
      }),
    [`GET ${BASE}`]: () => jsonResponse({ data: makeShop() }),
    ...routes,
  });
  const user = userEvent.setup();
  renderWithAppProviders(ui, { queryClient });
  return { fetchMock, user };
}

beforeEach(() => {
  resetNavigationMock();
  resetSessionStore();
  resetSessionModule();
  resetAuthBridge();
  navigationState.params = { shopId: SHOP_ID };
  navigationState.pathname = `/business/${SHOP_ID}/bills`;
});

describe("BillsList", () => {
  it("shows an employee only their bills, without the employee filter", async () => {
    const { fetchMock } = setup(<BillsList shopId={SHOP_ID} />, EMPLOYEE_BILLING_PERMISSIONS);
    expect(await screen.findByRole("heading", { name: "Your bills" })).toBeInTheDocument();
    expect(await screen.findByRole("table", { name: "Bills" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Created by")).not.toBeInTheDocument();
    expect(callsTo(fetchMock, `GET ${BASE}/employees`)).toHaveLength(0);
    const url = String(callsTo(fetchMock, `GET ${BASE}/bills`)[0]?.[0]);
    expect(url).not.toContain("createdBy");
  });

  it("gives an owner the employee filter and the server summary", async () => {
    const { fetchMock, user } = setup(<BillsList shopId={SHOP_ID} />, OWNER_BILLING_PERMISSIONS);
    expect(await screen.findByRole("heading", { name: "Bills" })).toBeInTheDocument();
    const summary = await screen.findByRole("region", { name: "Bills summary" });
    expect(within(summary).getByText("12")).toBeInTheDocument();
    expect(within(summary).getByText("₹2,345.00")).toBeInTheDocument();
    const createdBy = await screen.findByLabelText("Created by");
    await screen.findByRole("option", { name: "Ravi Sharma" });
    await user.selectOptions(createdBy, EMPLOYEE_USER_ID);
    await waitFor(() =>
      expect(String(callsTo(fetchMock, `GET ${BASE}/bills`).at(-1)?.[0])).toContain(
        `createdBy=${EMPLOYEE_USER_ID}`,
      ),
    );
  });

  it("turns a date preset into from/to dates", async () => {
    const { fetchMock, user } = setup(<BillsList shopId={SHOP_ID} />, OWNER_BILLING_PERMISSIONS);
    await user.selectOptions(await screen.findByLabelText("Date"), "today");
    await waitFor(() => {
      const url = String(callsTo(fetchMock, `GET ${BASE}/bills`).at(-1)?.[0]);
      expect(url).toMatch(/from=\d{4}-\d{2}-\d{2}&to=\d{4}-\d{2}-\d{2}/);
    });
    expect(navigationState.search).toContain("range=today");
  });
});

describe("CancelBillDialog", () => {
  it("needs a reason and sends it", async () => {
    const onOpenChange = vi.fn();
    const { fetchMock, user } = setup(
      <CancelBillDialog shopId={SHOP_ID} bill={makeBill()} open onOpenChange={onOpenChange} />,
      OWNER_BILLING_PERMISSIONS,
      {
        [`POST ${BASE}/bills/${BILL_ID}/cancel`]: () =>
          jsonResponse({ data: makeBill({ status: "cancelled", cancelReason: "Wrong items" }) }),
      },
    );
    const dialog = await screen.findByRole("alertdialog", {
      name: "Cancel bill INV/2026-27/00042?",
    });
    await user.click(within(dialog).getByRole("button", { name: "Cancel bill" }));
    expect(await within(dialog).findByText(/Say why the bill is cancelled/)).toBeInTheDocument();
    expect(callsTo(fetchMock, `POST ${BASE}/bills/${BILL_ID}/cancel`)).toHaveLength(0);

    await user.type(within(dialog).getByLabelText(/Reason/), "Wrong items");
    await user.click(within(dialog).getByRole("button", { name: "Cancel bill" }));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(sentJson(callsTo(fetchMock, `POST ${BASE}/bills/${BILL_ID}/cancel`)[0])).toEqual({
      reason: "Wrong items",
    });
  });
});

describe("BillView", () => {
  it("shows the invoice with actions, and owner payment and cancel controls for a due", async () => {
    const bill = makeBill({
      payment: {
        method: "cash",
        paidPaise: 3000,
        duePaise: 2000,
        status: "partial",
        reference: null,
      },
    });
    setup(<BillView shopId={SHOP_ID} billId={BILL_ID} />, OWNER_BILLING_PERMISSIONS, {
      [`GET ${BASE}/bills/${BILL_ID}`]: () => jsonResponse({ data: bill }),
      [`GET ${BASE}/customers/${bill.customer.shopCustomerId}`]: () =>
        jsonResponse({ data: makeShopCustomer() }),
    });
    expect(
      await screen.findByRole("article", { name: "Invoice INV/2026-27/00042" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Print" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Download PDF" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /WhatsApp/ })).toHaveAttribute(
      "href",
      expect.stringContaining("https://wa.me/919811122233"),
    );
    expect(screen.getByRole("button", { name: "Record payment" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel bill" })).toBeInTheDocument();
  });

  it("gives an employee no payment or cancel actions", async () => {
    setup(<BillView shopId={SHOP_ID} billId={BILL_ID} />, EMPLOYEE_BILLING_PERMISSIONS, {
      [`GET ${BASE}/bills/${BILL_ID}`]: () =>
        jsonResponse({
          data: makeBill({
            payment: {
              method: "cash",
              paidPaise: 0,
              duePaise: 5000,
              status: "pending",
              reference: null,
            },
          }),
        }),
    });
    await screen.findByRole("article", { name: "Invoice INV/2026-27/00042" });
    expect(screen.queryByRole("button", { name: "Record payment" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancel bill" })).not.toBeInTheDocument();
  });
});
