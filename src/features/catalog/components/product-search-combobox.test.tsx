import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { resetSessionModule, startSession } from "@/features/auth/session";
import { resetSessionStore } from "@/features/auth/session-store";
import { resetAuthBridge } from "@/lib/api";
import {
  callsTo,
  errorResponse,
  makeSession,
  renderWithAppProviders,
  stubApi,
} from "@/test/auth-fixtures";
import { makeProduct } from "@/test/catalog-fixtures";
import { jsonResponse } from "@/test/render";
import { pageMeta, SHOP_ID } from "@/test/shop-fixtures";

import { ProductSearchCombobox } from "./product-search-combobox";

const BASE = `/shops/${SHOP_ID}`;
const BUTTER = makeProduct({ id: "665f1c2a9b1e8a0033333333", name: "Amul Butter", sku: "BUT-1" });

function setup(routes: Parameters<typeof stubApi>[0] = {}) {
  startSession(makeSession());
  const fetchMock = stubApi({
    [`GET ${BASE}/products`]: () =>
      jsonResponse({ data: [makeProduct(), BUTTER], meta: pageMeta(2) }),
    ...routes,
  });
  const onSelect = vi.fn();
  renderWithAppProviders(
    // A surrounding form must never submit from the picker.
    <form onSubmit={() => onSubmit()}>
      <ProductSearchCombobox shopId={SHOP_ID} onSelect={onSelect} />
    </form>,
  );
  return { fetchMock, onSelect, user: userEvent.setup() };
}

const onSubmit = vi.fn();

beforeEach(() => {
  onSubmit.mockReset();
  resetSessionStore();
  resetSessionModule();
  resetAuthBridge();
});

describe("ProductSearchCombobox", () => {
  it("searches active products and picks one with the arrow keys", async () => {
    const { fetchMock, onSelect, user } = setup();
    const input = screen.getByRole("combobox", { name: "Find a product" });
    await user.type(input, "but");
    const list = await screen.findByRole("listbox", { name: "Matching products" });
    expect(await within(list).findByRole("option", { name: /Amul Butter/ })).toBeInTheDocument();
    const url = String(callsTo(fetchMock, `GET ${BASE}/products`).at(-1)?.[0]);
    expect(url).toContain("q=but");
    expect(url).toContain("status=active");

    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(input).toHaveAttribute("aria-activedescendant");
    await user.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledWith(BUTTER);
    expect(input).toHaveValue("");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("picks with the mouse", async () => {
    const { onSelect, user } = setup();
    await user.type(screen.getByRole("combobox"), "par");
    await user.click(await screen.findByRole("option", { name: /Parle-G Biscuits/ }));
    expect(onSelect).toHaveBeenCalledWith(makeProduct());
  });

  it("looks a scanned barcode up exactly on Enter", async () => {
    const { fetchMock, onSelect, user } = setup({
      [`GET ${BASE}/products/lookup`]: () => jsonResponse({ data: makeProduct() }),
    });
    await user.type(screen.getByRole("combobox"), "8901719100013{Enter}");
    await waitFor(() => expect(onSelect).toHaveBeenCalledWith(makeProduct()));
    expect(String(callsTo(fetchMock, `GET ${BASE}/products/lookup`)[0]?.[0])).toContain(
      "code=8901719100013",
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("says so when no product has the code", async () => {
    const { onSelect, user } = setup({
      [`GET ${BASE}/products/lookup`]: () => errorResponse(404, "not_found", "Not found."),
      [`GET ${BASE}/products`]: () => jsonResponse({ data: [], meta: pageMeta(0) }),
    });
    await user.type(screen.getByRole("combobox"), "0000000{Enter}");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      'No product has the code "0000000".',
    );
    expect(onSelect).not.toHaveBeenCalled();
  });
});
