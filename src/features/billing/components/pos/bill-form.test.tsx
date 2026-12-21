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
import {
  EMPLOYEE_BILLING_PERMISSIONS,
  makeBill,
  OWNER_BILLING_PERMISSIONS,
  previewFor,
} from "@/test/billing-fixtures";
import { makeProduct, PRODUCT_ID } from "@/test/catalog-fixtures";
import { navigationState, resetNavigationMock, router } from "@/test/next-navigation";
import { jsonResponse, makeTestQueryClient } from "@/test/render";
import { pageMeta, SHOP_ID } from "@/test/shop-fixtures";

import type { CreateBillBody } from "../../schemas";
import { BillForm } from "./bill-form";

vi.mock("next/navigation", () => import("@/test/next-navigation"));

const BASE = `/shops/${SHOP_ID}`;
const BARCODE = "8901719100013";

function setup(permissions: string[], routes: Parameters<typeof stubApi>[0] = {}) {
  startSession(makeSession());
  const queryClient = makeTestQueryClient();
  const membership = makeMembership({ shopId: SHOP_ID, permissions });
  queryClient.setQueryData(authKeys.memberships(), [membership]);
  const fetchMock = stubApi({
    "GET /me/memberships": () => jsonResponse({ data: [membership] }),
    [`GET ${BASE}/products`]: () => jsonResponse({ data: [makeProduct()], meta: pageMeta(1) }),
    [`GET ${BASE}/products/lookup`]: () => jsonResponse({ data: makeProduct() }),
    [`POST ${BASE}/bills/preview`]: (_url, init) =>
      jsonResponse({ data: previewFor(JSON.parse(String(init?.body)) as CreateBillBody) }),
    ...routes,
  });
  const user = userEvent.setup();
  renderWithAppProviders(<BillForm shopId={SHOP_ID} />, { queryClient });
  return { fetchMock, user };
}

async function scan(user: ReturnType<typeof userEvent.setup>) {
  const search = screen.getByRole("combobox", { name: "Add a product" });
  await user.type(search, `${BARCODE}{Enter}`);
}

function keyOf(call: Parameters<typeof fetch> | undefined): string | null {
  return new Headers(call?.[1]?.headers).get("Idempotency-Key");
}

beforeEach(() => {
  resetNavigationMock();
  resetSessionStore();
  resetSessionModule();
  resetAuthBridge();
  navigationState.params = { shopId: SHOP_ID };
  navigationState.pathname = `/business/${SHOP_ID}/bills/new`;
});

describe("BillForm (POS)", () => {
  it("adds a scanned product and bumps its quantity when scanned again; totals come from the server", async () => {
    const { user, fetchMock } = setup(EMPLOYEE_BILLING_PERMISSIONS);
    await scan(user);
    expect(
      await screen.findByRole("textbox", { name: "Quantity of Parle-G Biscuits" }),
    ).toHaveValue("1");
    await scan(user);
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "Quantity of Parle-G Biscuits" })).toHaveValue(
        "2",
      ),
    );
    expect(screen.getAllByRole("listitem").filter((item) => item.dataset.line)).toHaveLength(1);
    await waitFor(() => expect(screen.getByTestId("grand-total")).toHaveTextContent("₹50.00"));
    const previews = callsTo(fetchMock, `POST ${BASE}/bills/preview`);
    expect(sentJson(previews.at(-1))).toMatchObject({
      items: [{ productId: PRODUCT_ID, quantity: 2 }],
      payment: { paidPaise: 0 },
    });
  });

  it("hides discount and price editing without bill.discount", async () => {
    const { user } = setup(EMPLOYEE_BILLING_PERMISSIONS);
    await scan(user);
    await screen.findByRole("textbox", { name: "Quantity of Parle-G Biscuits" });
    expect(screen.queryByRole("textbox", { name: /Unit price of/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add discount" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Bill date")).not.toBeInTheDocument();
  });

  it("offers discount, price and bill date with bill.discount and bill.view_all", async () => {
    const { user } = setup(OWNER_BILLING_PERMISSIONS);
    await scan(user);
    expect(
      await screen.findByRole("textbox", { name: "Unit price of Parle-G Biscuits" }),
    ).toHaveValue("25");
    expect(screen.getByRole("button", { name: "Add discount" })).toBeInTheDocument();
    expect(screen.getByLabelText("Bill date")).toBeInTheDocument();
  });

  it("blocks a due without a saved customer", async () => {
    const { user, fetchMock } = setup(EMPLOYEE_BILLING_PERMISSIONS, {
      [`POST ${BASE}/bills`]: () => jsonResponse({ data: makeBill() }, { status: 201 }),
    });
    await scan(user);
    await waitFor(() => expect(screen.getByTestId("grand-total")).toHaveTextContent("₹25.00"));
    await user.click(screen.getByRole("button", { name: "None" }));
    expect(await screen.findByText(/needs a saved customer/)).toBeInTheDocument();
    expect(screen.getByText("Due ₹25.00")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save bill" }));
    expect(callsTo(fetchMock, `POST ${BASE}/bills`)).toHaveLength(0);
  });

  it("reuses the Idempotency-Key on retry and uses a new one after a success", async () => {
    const bill = makeBill();
    const { user, fetchMock } = setup(EMPLOYEE_BILLING_PERMISSIONS, {
      [`POST ${BASE}/bills`]: [
        errorResponse(503, "service_unavailable", "Try again."),
        jsonResponse({ data: bill }, { status: 201 }),
        jsonResponse({ data: bill }, { status: 201 }),
      ],
    });
    await scan(user);
    await waitFor(() => expect(screen.getByTestId("grand-total")).toHaveTextContent("₹25.00"));
    await user.click(screen.getByRole("button", { name: "Save bill" }));
    expect(await screen.findByText("The bill wasn't saved")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Save bill" }));
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith(`/business/${SHOP_ID}/bills/${bill.id}?saved=1`),
    );
    const [first, retry] = callsTo(fetchMock, `POST ${BASE}/bills`);
    expect(keyOf(first)).toMatch(/^[0-9a-f-]{36}$/);
    expect(keyOf(retry)).toBe(keyOf(first));
    expect(sentJson(retry)).toMatchObject({ payment: { method: "cash", paidPaise: 2500 } });

    // The form is empty again; the next bill gets a fresh key.
    expect(
      screen.queryByRole("textbox", { name: "Quantity of Parle-G Biscuits" }),
    ).not.toBeInTheDocument();
    await scan(user);
    await waitFor(() => expect(screen.getByTestId("grand-total")).toHaveTextContent("₹25.00"));
    await user.click(screen.getByRole("button", { name: "Save bill" }));
    await waitFor(() => expect(callsTo(fetchMock, `POST ${BASE}/bills`)).toHaveLength(3));
    expect(keyOf(callsTo(fetchMock, `POST ${BASE}/bills`)[2])).not.toBe(keyOf(first));
  });

  it("waits for the totals to refresh when Save is pressed mid-update, then saves", async () => {
    const bill = makeBill();
    const { user, fetchMock } = setup(EMPLOYEE_BILLING_PERMISSIONS, {
      [`POST ${BASE}/bills`]: () => jsonResponse({ data: bill }, { status: 201 }),
    });
    await scan(user);
    await waitFor(() => expect(screen.getByTestId("grand-total")).toHaveTextContent("₹25.00"));
    // Change the draft and save at once, before the new preview has answered.
    await scan(user);
    await user.click(screen.getByRole("button", { name: /save bill|saving bill/i }));
    expect(screen.queryByText("The bill wasn't saved")).not.toBeInTheDocument();
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith(`/business/${SHOP_ID}/bills/${bill.id}?saved=1`),
    );
    const [saved] = callsTo(fetchMock, `POST ${BASE}/bills`);
    expect(sentJson(saved)).toMatchObject({
      items: [{ productId: PRODUCT_ID, quantity: 2 }],
      payment: { method: "cash", paidPaise: 5000 },
    });
  });

  it("highlights the line and shows what is available on insufficient_stock", async () => {
    const { user } = setup(EMPLOYEE_BILLING_PERMISSIONS, {
      [`POST ${BASE}/bills`]: () =>
        jsonResponse(
          {
            error: {
              code: "insufficient_stock",
              message: "Not enough stock.",
              details: { productId: PRODUCT_ID, available: 1 },
              requestId: "req-9",
            },
          },
          { status: 409 },
        ),
    });
    await scan(user);
    await scan(user);
    await waitFor(() => expect(screen.getByTestId("grand-total")).toHaveTextContent("₹50.00"));
    await user.click(screen.getByRole("button", { name: "Save bill" }));
    expect(await screen.findByText(/only 1 pcs available/)).toBeInTheDocument();
    const line = screen.getAllByRole("listitem").find((item) => item.dataset.line === PRODUCT_ID);
    expect(line).toHaveAttribute("data-invalid", "true");
    expect(screen.getByText(/Lower the highlighted quantities/)).toBeInTheDocument();

    // Changing the quantity clears the highlight.
    await user.click(
      within(line!).getByRole("button", { name: "Decrease quantity of Parle-G Biscuits" }),
    );
    expect(screen.queryByText(/only 1 pcs available/)).not.toBeInTheDocument();
  });

  it("saves with Ctrl+Enter and focuses the search with F2", async () => {
    const { user, fetchMock } = setup(EMPLOYEE_BILLING_PERMISSIONS, {
      [`POST ${BASE}/bills`]: () => jsonResponse({ data: makeBill() }, { status: 201 }),
    });
    await scan(user);
    await waitFor(() => expect(screen.getByTestId("grand-total")).toHaveTextContent("₹25.00"));
    await user.click(screen.getByLabelText("Name"));
    await user.keyboard("{F2}");
    expect(screen.getByRole("combobox", { name: "Add a product" })).toHaveFocus();
    await user.keyboard("{Control>}{Enter}{/Control}");
    await waitFor(() => expect(callsTo(fetchMock, `POST ${BASE}/bills`)).toHaveLength(1));
  });

  it("shows a permission-denied state without bill.create", async () => {
    setup(["shop.view"]);
    expect(await screen.findByText("You can't create bills in this shop")).toBeInTheDocument();
  });
});
