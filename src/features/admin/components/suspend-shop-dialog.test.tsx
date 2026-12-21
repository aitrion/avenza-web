import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import {
  callsTo,
  errorResponse,
  renderWithAppProviders,
  sentJson,
  stubApi,
} from "@/test/auth-fixtures";
import { jsonResponse, makeTestQueryClient } from "@/test/render";
import { makeShop, SHOP_ID } from "@/test/shop-fixtures";

import { adminKeys } from "../queries";
import { SuspendShopDialog } from "./suspend-shop-dialog";

function renderDialog(onOpenChange = vi.fn()) {
  const queryClient = makeTestQueryClient();
  queryClient.setQueryData(adminKeys.shop(SHOP_ID), makeShop());
  renderWithAppProviders(
    <SuspendShopDialog
      shopId={SHOP_ID}
      shopName="Sharma General Store"
      open
      onOpenChange={onOpenChange}
    />,
    { queryClient },
  );
  return { queryClient, onOpenChange };
}

describe("SuspendShopDialog", () => {
  it("requires a reason before suspending", async () => {
    const fetchMock = stubApi({});
    renderDialog();

    expect(
      screen.getByRole("alertdialog", { name: "Suspend Sharma General Store?" }),
    ).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("button", { name: "Suspend shop" }));

    expect(await screen.findByText(/Explain why in a few words/)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends the reason, stores the suspended shop and closes", async () => {
    const suspended = makeShop({
      status: "suspended",
      isAccessible: false,
      suspendedReason: "Unpaid",
    });
    const fetchMock = stubApi({
      [`POST /admin/shops/${SHOP_ID}/suspend`]: [jsonResponse({ data: suspended })],
    });
    const { queryClient, onOpenChange } = renderDialog();
    const user = userEvent.setup();

    await user.type(screen.getByLabelText(/^Reason/), "Subscription unpaid since November");
    await user.click(screen.getByRole("button", { name: "Suspend shop" }));

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(sentJson(callsTo(fetchMock, `POST /admin/shops/${SHOP_ID}/suspend`)[0])).toEqual({
      reason: "Subscription unpaid since November",
    });
    expect(queryClient.getQueryData(adminKeys.shop(SHOP_ID))).toMatchObject({
      status: "suspended",
    });
  });

  it("keeps the dialog open with a clear message when the transition is not allowed", async () => {
    stubApi({
      [`POST /admin/shops/${SHOP_ID}/suspend`]: [
        errorResponse(409, "invalid_state_transition", "Already suspended."),
      ],
    });
    const { onOpenChange } = renderDialog();
    const user = userEvent.setup();

    await user.type(screen.getByLabelText(/^Reason/), "Duplicate listing");
    await user.click(screen.getByRole("button", { name: "Suspend shop" }));

    expect(
      await screen.findByText("This shop is already suspended. Refresh to see its status."),
    ).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });
});
