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
  CUSTOMER_ID,
  EMPLOYEE_BILLING_PERMISSIONS,
  ENTRY_ID,
  makeBillSummary,
  makeKhataAccount,
  makeKhataEntry,
  OWNER_BILLING_PERMISSIONS,
} from "@/test/billing-fixtures";
import { navigationState, resetNavigationMock } from "@/test/next-navigation";
import { jsonResponse, makeTestQueryClient } from "@/test/render";
import { pageMeta, SHOP_ID } from "@/test/shop-fixtures";

import { CustomerKhata } from "./customer-khata";
import { KhataOverview } from "./khata-overview";
import { RecordPaymentDialog } from "./record-payment-dialog";
import { ReverseEntryDialog } from "./reverse-entry-dialog";

vi.mock("next/navigation", () => import("@/test/next-navigation"));

const BASE = `/shops/${SHOP_ID}`;
const KHATA = `${BASE}/customers/${CUSTOMER_ID}/khata`;

const ENTRIES = [
  makeKhataEntry({
    id: "665f1c2a9b1e8a0000000004",
    type: "reversal",
    amountPaise: 50000,
    method: null,
    reversedEntryId: ENTRY_ID,
    note: "Cheque bounced",
    balanceAfterPaise: 170000,
    entryDate: "2026-12-21",
  }),
  makeKhataEntry({ id: ENTRY_ID, balanceAfterPaise: 120000 }),
  makeKhataEntry({
    id: "665f1c2a9b1e8a0000000002",
    type: "debit",
    amountPaise: 170000,
    method: null,
    billId: BILL_ID,
    invoiceNumber: "INV/2026-27/00042",
    balanceAfterPaise: 170000,
    entryDate: "2026-12-18",
  }),
];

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
    [`GET ${KHATA}`]: () =>
      jsonResponse({
        data: { account: makeKhataAccount({ balancePaise: 170000 }), entries: ENTRIES },
        meta: pageMeta(3),
      }),
    [`GET ${BASE}/customers/${CUSTOMER_ID}/bills`]: () =>
      jsonResponse({
        data: [
          makeBillSummary({
            payment: { method: "cash", paidPaise: 0, duePaise: 170000, status: "pending" },
          }),
          makeBillSummary({ id: "665f1c2a9b1e8a0000000009", invoiceNumber: "INV/2026-27/00001" }),
        ],
        meta: pageMeta(2),
      }),
    [`GET ${BASE}/khata/summary`]: () =>
      jsonResponse({
        data: { totalPendingPaise: 950000, customersWithDue: 7, collectedThisMonthPaise: 120000 },
      }),
    [`GET ${BASE}/khata`]: () =>
      jsonResponse({
        data: [makeKhataAccount()],
        meta: pageMeta(1),
        summary: { totalPendingPaise: 950000, customersWithDue: 7 },
      }),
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
});

describe("RecordPaymentDialog", () => {
  it("sends paise and the bill id when opened from a bill, capped at its due", async () => {
    const onOpenChange = vi.fn();
    const { fetchMock, user } = setup(
      <RecordPaymentDialog
        shopId={SHOP_ID}
        customerId={CUSTOMER_ID}
        customerName="Meena Gupta"
        balancePaise={170000}
        bill={{ id: BILL_ID, invoiceNumber: "INV/2026-27/00042", duePaise: 20000 }}
        open
        onOpenChange={onOpenChange}
      />,
      OWNER_BILLING_PERMISSIONS,
      {
        [`POST ${KHATA}/payments`]: () =>
          jsonResponse({ data: makeKhataEntry({ amountPaise: 15050 }) }, { status: 201 }),
      },
    );
    const dialog = await screen.findByRole("dialog", { name: "Record payment" });
    const amount = within(dialog).getByLabelText(/Amount received/);
    await user.type(amount, "250");
    await user.click(within(dialog).getByRole("button", { name: "Record payment" }));
    expect(
      await within(dialog).findByText(/can't be more than the amount due/),
    ).toBeInTheDocument();

    await user.clear(amount);
    await user.type(amount, "150.50");
    await user.selectOptions(within(dialog).getByLabelText("Method"), "upi");
    await user.click(within(dialog).getByRole("button", { name: "Record payment" }));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(sentJson(callsTo(fetchMock, `POST ${KHATA}/payments`)[0])).toEqual({
      amountPaise: 15050,
      method: "upi",
      billId: BILL_ID,
    });
  });

  it("offers Full balance and an optional unpaid bill from the khata", async () => {
    const { fetchMock, user } = setup(
      <RecordPaymentDialog
        shopId={SHOP_ID}
        customerId={CUSTOMER_ID}
        customerName="Meena Gupta"
        balancePaise={170000}
        open
        onOpenChange={vi.fn()}
      />,
      OWNER_BILLING_PERMISSIONS,
      {
        [`POST ${KHATA}/payments`]: () =>
          jsonResponse({ data: makeKhataEntry({ amountPaise: 170000 }) }, { status: 201 }),
      },
    );
    const dialog = await screen.findByRole("dialog", { name: "Record payment" });
    await user.click(within(dialog).getByRole("button", { name: "Full balance" }));
    expect(within(dialog).getByLabelText(/Amount received/)).toHaveValue("1700");
    const billSelect = within(dialog).getByLabelText(/Apply to bill/);
    // Only the unpaid bill is offered.
    await within(billSelect).findByRole("option", { name: /INV\/2026-27\/00042/ });
    expect(within(billSelect).queryByRole("option", { name: /00001/ })).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Record payment" }));
    await waitFor(() => expect(callsTo(fetchMock, `POST ${KHATA}/payments`)).toHaveLength(1));
    expect(sentJson(callsTo(fetchMock, `POST ${KHATA}/payments`)[0])).toEqual({
      amountPaise: 170000,
      method: "cash",
    });
  });
});

describe("ReverseEntryDialog", () => {
  it("asks for a reason and posts the reversal", async () => {
    const onOpenChange = vi.fn();
    const { fetchMock, user } = setup(
      <ReverseEntryDialog
        shopId={SHOP_ID}
        entry={makeKhataEntry({ amountPaise: 50000 })}
        onOpenChange={onOpenChange}
      />,
      OWNER_BILLING_PERMISSIONS,
      {
        [`POST ${BASE}/khata/entries/${ENTRY_ID}/reverse`]: () =>
          jsonResponse({ data: makeKhataEntry({ type: "reversal" }) }, { status: 201 }),
      },
    );
    const dialog = await screen.findByRole("alertdialog", { name: "Reverse this entry?" });
    expect(dialog).toHaveTextContent("Payment of ₹500.00");
    await user.click(within(dialog).getByRole("button", { name: "Reverse entry" }));
    expect(await within(dialog).findByText(/Say why the entry is reversed/)).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText(/Reason/), "Cheque bounced");
    await user.click(within(dialog).getByRole("button", { name: "Reverse entry" }));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(
      sentJson(callsTo(fetchMock, `POST ${BASE}/khata/entries/${ENTRY_ID}/reverse`)[0]),
    ).toEqual({ reason: "Cheque bounced" });
  });
});

describe("CustomerKhata", () => {
  it("shows the ledger with links and struck-through reversed entries", async () => {
    setup(
      <CustomerKhata shopId={SHOP_ID} customerId={CUSTOMER_ID} canManage />,
      OWNER_BILLING_PERMISSIONS,
    );
    expect(await screen.findByTestId("khata-balance")).toHaveTextContent("₹1,700.00");
    const rows = screen.getAllByTestId("khata-row");
    expect(rows).toHaveLength(3);
    expect(within(rows[0]!).getByText(/Reverses payment of ₹500.00/)).toBeInTheDocument();
    expect(within(rows[1]!).getByText("Reversed")).toBeInTheDocument();
    expect(within(rows[1]!).getByText("Payment")).toHaveClass("line-through");
    expect(within(rows[2]!).getByRole("link", { name: "INV/2026-27/00042" })).toHaveAttribute(
      "href",
      `/business/${SHOP_ID}/bills/${BILL_ID}`,
    );
    // Owner actions; a reversed payment and a bill due can't be reversed.
    expect(screen.getByRole("button", { name: "Record payment" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add credit" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Reverse/ })).not.toBeInTheDocument();
  });

  it("is read-only for employees", async () => {
    setup(
      <CustomerKhata shopId={SHOP_ID} customerId={CUSTOMER_ID} canManage={false} />,
      EMPLOYEE_BILLING_PERMISSIONS,
    );
    await screen.findByTestId("khata-balance");
    expect(screen.queryByRole("button", { name: "Record payment" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add credit" })).not.toBeInTheDocument();
  });
});

describe("KhataOverview", () => {
  it("shows the shop-wide summary and accounts with pending balances", async () => {
    const { fetchMock } = setup(<KhataOverview shopId={SHOP_ID} />, EMPLOYEE_BILLING_PERMISSIONS);
    const summary = await screen.findByRole("region", { name: "Khata summary" });
    expect(await within(summary).findByText("₹9,500.00")).toBeInTheDocument();
    expect(within(summary).getByText("7")).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: "Meena Gupta" })).toHaveAttribute(
      "href",
      `/business/${SHOP_ID}/khata/${CUSTOMER_ID}`,
    );
    expect(String(callsTo(fetchMock, `GET ${BASE}/khata`)[0]?.[0])).toContain("onlyPending=true");
  });
});
