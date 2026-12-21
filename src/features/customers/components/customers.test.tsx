import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";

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
import {
  CUSTOMER_ID,
  EMPLOYEE_BILLING_PERMISSIONS,
  makeBillSummary,
  makeShopCustomer,
  OWNER_BILLING_PERMISSIONS,
} from "@/test/billing-fixtures";
import { navigationState, resetNavigationMock, router } from "@/test/next-navigation";
import { jsonResponse, makeTestQueryClient } from "@/test/render";
import { pageMeta, SHOP_ID } from "@/test/shop-fixtures";

import { CustomerDetail } from "./customer-detail";
import { CustomersList } from "./customers-list";

vi.mock("next/navigation", () => import("@/test/next-navigation"));

const BASE = `/shops/${SHOP_ID}`;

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
    [`GET ${BASE}/customers`]: () =>
      jsonResponse({ data: [makeShopCustomer()], meta: pageMeta(1) }),
    [`GET ${BASE}/customers/${CUSTOMER_ID}`]: () => jsonResponse({ data: makeShopCustomer() }),
    [`GET ${BASE}/customers/${CUSTOMER_ID}/bills`]: () =>
      jsonResponse({ data: [makeBillSummary()], meta: pageMeta(1) }),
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
  navigationState.pathname = `/business/${SHOP_ID}/customers`;
});

describe("CustomersList", () => {
  it("lists customers with their khata balance and filters by balance", async () => {
    const { fetchMock, user } = setup(
      <CustomersList shopId={SHOP_ID} />,
      EMPLOYEE_BILLING_PERMISSIONS,
    );
    const table = await screen.findByRole("table", { name: "Customers" });
    expect(within(table).getByText("Owes ₹1,200.00")).toBeInTheDocument();
    expect(within(table).getByText("AVENZA account")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "With balance" }));
    await waitFor(() =>
      expect(String(callsTo(fetchMock, `GET ${BASE}/customers`).at(-1)?.[0])).toContain(
        "hasBalance=true",
      ),
    );
  });

  it("adds a customer and maps phone_taken to the phone field", async () => {
    const { fetchMock, user } = setup(
      <CustomersList shopId={SHOP_ID} />,
      OWNER_BILLING_PERMISSIONS,
      {
        [`POST ${BASE}/customers`]: [
          errorResponse(409, "phone_taken", "Phone taken."),
          jsonResponse(
            { data: makeShopCustomer({ id: "665f1c2a9b1e8a0000000077" }) },
            { status: 201 },
          ),
        ],
      },
    );
    await user.click(await screen.findByRole("button", { name: "Add customer" }));
    const dialog = await screen.findByRole("dialog", { name: "Add customer" });
    await user.type(within(dialog).getByLabelText(/Name/), "Meena Gupta");
    await user.type(within(dialog).getByLabelText(/Phone/), "98111 22233");
    await user.click(within(dialog).getByRole("button", { name: "Add customer" }));
    expect(
      await within(dialog).findByText(
        "Another customer of this shop already has this phone number.",
      ),
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Add customer" }));
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith(
        `/business/${SHOP_ID}/customers/665f1c2a9b1e8a0000000077`,
      ),
    );
    expect(sentJson(callsTo(fetchMock, `POST ${BASE}/customers`)[0])).toEqual({
      name: "Meena Gupta",
      phone: "9811122233",
    });
  });

  it("hides Add customer without customer.create", async () => {
    setup(<CustomersList shopId={SHOP_ID} />, ["customer.view"]);
    await screen.findByRole("table", { name: "Customers" });
    expect(screen.queryByRole("button", { name: "Add customer" })).not.toBeInTheDocument();
  });
});

describe("CustomerDetail", () => {
  it("shows stats and purchase history; Edit needs customer.manage", async () => {
    setup(
      <CustomerDetail shopId={SHOP_ID} customerId={CUSTOMER_ID} />,
      EMPLOYEE_BILLING_PERMISSIONS,
    );
    expect(await screen.findByRole("heading", { name: "Meena Gupta" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Customer summary" })).toHaveTextContent("₹4,500.00");
    expect(await screen.findByRole("table", { name: "Bills" })).toHaveTextContent(
      "INV/2026-27/00042",
    );
    expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Khata" })).toBeInTheDocument();
  });

  it("lets an owner edit, sending only what changed", async () => {
    const { fetchMock, user } = setup(
      <CustomerDetail shopId={SHOP_ID} customerId={CUSTOMER_ID} />,
      OWNER_BILLING_PERMISSIONS,
      {
        [`PATCH ${BASE}/customers/${CUSTOMER_ID}`]: () =>
          jsonResponse({ data: makeShopCustomer({ name: "Meena G." }) }),
      },
    );
    await user.click(await screen.findByRole("button", { name: "Edit" }));
    const dialog = await screen.findByRole("dialog", { name: "Edit customer" });
    const name = within(dialog).getByLabelText(/Name/);
    await user.clear(name);
    await user.type(name, "Meena G.");
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(callsTo(fetchMock, `PATCH ${BASE}/customers/${CUSTOMER_ID}`)).toHaveLength(1),
    );
    expect(sentJson(callsTo(fetchMock, `PATCH ${BASE}/customers/${CUSTOMER_ID}`)[0])).toEqual({
      name: "Meena G.",
    });
  });
});
