import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { authKeys } from "@/features/auth/queries";
import { installAuthBridge, resetSessionModule, startSession } from "@/features/auth/session";
import { resetSessionStore } from "@/features/auth/session-store";
import { resetAuthBridge } from "@/lib/api";
import {
  callsTo,
  errorResponse,
  makeMembership,
  makeSession,
  renderWithAppProviders,
  stubApi,
} from "@/test/auth-fixtures";
import { navigationState, resetNavigationMock, router } from "@/test/next-navigation";
import { jsonResponse, makeTestQueryClient } from "@/test/render";
import {
  EMPLOYEE_M5_PERMISSIONS,
  makeEmployeesReport,
  makeInventoryReport,
  makeKhataReport,
  makePaymentsReport,
  makeProductsReport,
  makeSalesReport,
  makeTaxReport,
  OWNER_M5_PERMISSIONS,
} from "@/test/report-fixtures";
import { SHOP_ID } from "@/test/shop-fixtures";

import { ReportsView } from "./reports-view";

vi.mock("next/navigation", () => import("@/test/next-navigation"));

const BASE = `/shops/${SHOP_ID}/reports`;
const PATH = `/business/${SHOP_ID}/reports`;
// 21 Dec 2026 20:00 UTC is already Tuesday 22 Dec in India.
const NOW = new Date("2026-12-21T20:00:00Z");

const REPORTS = {
  sales: makeSalesReport,
  products: () => makeProductsReport(false),
  employees: makeEmployeesReport,
  payments: makePaymentsReport,
  tax: makeTaxReport,
  inventory: () => makeInventoryReport(false),
  khata: makeKhataReport,
};

function csvResponse(filename = "avenza-sales-2026-12-01-to-2026-12-22.csv") {
  return new Response("Day,Bills\n2026-12-01,2\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

function setup(permissions = OWNER_M5_PERMISSIONS, csv?: () => Response) {
  installAuthBridge();
  startSession(makeSession());
  const queryClient = makeTestQueryClient();
  const membership = makeMembership({ shopId: SHOP_ID, permissions });
  queryClient.setQueryData(authKeys.memberships(), [membership]);
  const routes = Object.fromEntries(
    Object.entries(REPORTS).map(([kind, make]) => [
      `GET ${BASE}/${kind}`,
      (url: string) => (url.includes("format=csv") && csv ? csv() : jsonResponse({ data: make() })),
    ]),
  );
  const fetchMock = stubApi({
    "GET /me/memberships": () => jsonResponse({ data: [membership] }),
    ...routes,
  });
  renderWithAppProviders(<ReportsView shopId={SHOP_ID} />, { queryClient });
  return fetchMock;
}

/** The query string of the last request for a report. */
function lastQuery(fetchMock: ReturnType<typeof stubApi>, kind: string) {
  const calls = callsTo(fetchMock, `GET ${BASE}/${kind}`);
  const url = String(calls.at(-1)?.[0] ?? "");
  return Object.fromEntries(new URL(url, "http://x").searchParams);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  resetNavigationMock();
  resetSessionStore();
  resetSessionModule();
  resetAuthBridge();
  navigationState.pathname = PATH;
  navigationState.params = { shopId: SHOP_ID };
});

afterEach(() => {
  vi.useRealTimers();
});

describe("ReportsView", () => {
  it("opens the sales report for this month in India time, with a chart and a table", async () => {
    const fetchMock = setup();
    const table = await screen.findByRole("table", { name: "Sales by day" });
    expect(lastQuery(fetchMock, "sales")).toEqual({
      from: "2026-12-01",
      to: "2026-12-22",
      groupBy: "day",
    });
    expect(screen.getByRole("tab", { name: "Sales" })).toHaveAttribute("aria-selected", "true");
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((th) => th.textContent),
    ).toEqual(["Day", "Bills", "Gross", "Discount", "Tax", "Net sales", "Paid", "Due"]);
    expect(within(table).getByRole("rowheader", { name: "Tue, 1 Dec, 2026" })).toBeInTheDocument();
    const footer = within(table).getByRole("rowheader", { name: "Total" }).closest("tr");
    expect(footer).toHaveTextContent("₹1,009.00");
    expect(screen.getByRole("group", { name: "Net sales by day" })).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Thu, 3 Dec, 2026: ₹600.00, 3 bills" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/1 Dec 2026 to 22 Dec 2026 · India time/)).toBeInTheDocument();
  });

  it("keeps the tab in the URL and fetches only the open tab", async () => {
    const user = userEvent.setup();
    const fetchMock = setup();
    await screen.findByRole("table", { name: "Sales by day" });
    await user.click(screen.getByRole("tab", { name: "Products" }));
    expect(router.replace).toHaveBeenLastCalledWith(`${PATH}?tab=products`, { scroll: false });
    const table = await screen.findByRole("table", { name: "Products sold, highest sales first" });
    // Cost and profit are withheld: "—", with a note.
    const row = within(table)
      .getByRole("rowheader", { name: /Parle-G Biscuits/ })
      .closest("tr");
    expect(within(row as HTMLElement).getAllByText("—")).toHaveLength(2);
    expect(screen.getByText(/Cost and profit show “—”/)).toBeInTheDocument();
    expect(callsTo(fetchMock, `GET ${BASE}/employees`)).toHaveLength(0);
    expect(callsTo(fetchMock, `GET ${BASE}/products`)).toHaveLength(1);
  });

  it("puts a preset range in the URL and sends its India-time dates", async () => {
    const user = userEvent.setup();
    const fetchMock = setup();
    await screen.findByRole("table", { name: "Sales by day" });
    await user.selectOptions(screen.getByLabelText("Date range"), "last-month");
    expect(router.replace).toHaveBeenLastCalledWith(`${PATH}?range=last-month`, { scroll: false });
    await vi.waitFor(() =>
      expect(lastQuery(fetchMock, "sales")).toMatchObject({ from: "2026-11-01", to: "2026-11-30" }),
    );
    await user.selectOptions(screen.getByLabelText("Date range"), "today");
    await vi.waitFor(() =>
      expect(lastQuery(fetchMock, "sales")).toMatchObject({ from: "2026-12-22", to: "2026-12-22" }),
    );
    await user.selectOptions(screen.getByLabelText("Date range"), "week");
    await vi.waitFor(() =>
      expect(lastQuery(fetchMock, "sales")).toMatchObject({ from: "2026-12-21", to: "2026-12-22" }),
    );
  });

  it("starts a custom range from the current dates and syncs both to the URL", async () => {
    const user = userEvent.setup();
    setup();
    await screen.findByRole("table", { name: "Sales by day" });
    await user.selectOptions(screen.getByLabelText("Date range"), "custom");
    expect(router.replace).toHaveBeenLastCalledWith(
      `${PATH}?range=custom&from=2026-12-01&to=2026-12-22`,
      { scroll: false },
    );
    expect(screen.getByLabelText("From")).toHaveValue("2026-12-01");
    expect(screen.getByLabelText("To")).toHaveValue("2026-12-22");
  });

  it("reads tab, custom range and grouping from the URL", async () => {
    navigationState.search = "tab=tax&range=custom&from=2026-10-01&to=2026-10-31";
    const fetchMock = setup();
    expect(await screen.findByRole("table", { name: "GST by rate" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "GST / Tax" })).toHaveAttribute("aria-selected", "true");
    expect(lastQuery(fetchMock, "tax")).toEqual({ from: "2026-10-01", to: "2026-10-31" });
    expect(screen.getByRole("rowheader", { name: "18%" })).toBeInTheDocument();
  });

  it("switches sales to months through the URL", async () => {
    const user = userEvent.setup();
    const fetchMock = setup();
    await screen.findByRole("table", { name: "Sales by day" });
    await user.click(screen.getByRole("button", { name: "By month" }));
    expect(router.replace).toHaveBeenLastCalledWith(`${PATH}?groupBy=month`, { scroll: false });
    await vi.waitFor(() =>
      expect(lastQuery(fetchMock, "sales")).toMatchObject({ groupBy: "month" }),
    );
  });

  it("blocks an invalid custom range with field errors and sends nothing", async () => {
    navigationState.search = "range=custom&from=2026-12-10&to=2026-12-01";
    const fetchMock = setup();
    expect(
      await screen.findByText("The end date must be on or after the start date."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("To")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Pick a valid date range to see this report.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Download CSV/ })).toBeDisabled();
    expect(callsTo(fetchMock, `GET ${BASE}/sales`)).toHaveLength(0);
  });

  it("rejects a custom range longer than 366 days", async () => {
    navigationState.search = "range=custom&from=2025-01-01&to=2026-12-01";
    const fetchMock = setup();
    expect(await screen.findByText("Pick a range of at most 366 days.")).toBeInTheDocument();
    expect(callsTo(fetchMock, `GET ${BASE}/sales`)).toHaveLength(0);
  });

  it("says the khata report ignores the range and sends no dates", async () => {
    navigationState.search = "tab=khata";
    const fetchMock = setup();
    expect(
      await screen.findByRole("table", { name: "Pending khata by customer" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/the date range doesn't apply to it/)).toBeInTheDocument();
    expect(lastQuery(fetchMock, "khata")).toEqual({});
  });

  it("shows inventory states as words and withheld values as —", async () => {
    navigationState.search = "tab=inventory";
    setup();
    const table = await screen.findByRole("table", { name: "Stock by product" });
    expect(within(table).getByText("Low")).toBeInTheDocument();
    const values = screen.getByRole("region", { name: "Inventory totals" });
    expect(within(values).getByText("—")).toBeInTheDocument();
  });

  it("downloads the CSV through the authenticated client and saves it under the server's filename", async () => {
    const user = userEvent.setup();
    const createObjectURL = vi.fn(() => "blob:report");
    Object.defineProperty(URL, "createObjectURL", { value: createObjectURL, configurable: true });
    Object.defineProperty(URL, "revokeObjectURL", { value: vi.fn(), configurable: true });
    const saved: { download: string; href: string }[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      saved.push({ download: this.download, href: this.href });
    });
    const fetchMock = setup(OWNER_M5_PERMISSIONS, () => csvResponse());
    await screen.findByRole("table", { name: "Sales by day" });

    await user.click(screen.getByRole("button", { name: /Download CSV/ }));

    expect(
      await screen.findByText(/downloaded as avenza-sales-2026-12-01-to-2026-12-22\.csv/),
    ).toBeInTheDocument();
    const csvCall = callsTo(fetchMock, `GET ${BASE}/sales`).find(([url]) =>
      String(url).includes("format=csv"),
    );
    expect(String(csvCall?.[0])).toBe(
      `/api/v1${BASE}/sales?from=2026-12-01&to=2026-12-22&groupBy=day&format=csv`,
    );
    expect(String(csvCall?.[0])).not.toContain("access-1");
    expect(new Headers(csvCall?.[1]?.headers).get("Authorization")).toBe("Bearer access-1");
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(saved).toEqual([
      { download: "avenza-sales-2026-12-01-to-2026-12-22.csv", href: "blob:report" },
    ]);
  });

  it("shows a toast when the download fails", async () => {
    const user = userEvent.setup();
    setup(OWNER_M5_PERMISSIONS, () => errorResponse(403, "forbidden", "No."));
    await screen.findByRole("table", { name: "Sales by day" });
    await user.click(screen.getByRole("button", { name: /Download CSV/ }));
    expect(
      await screen.findByText("You don't have access to download reports."),
    ).toBeInTheDocument();
  });

  it("shows the permission-denied state to a member without report.view and fetches nothing", async () => {
    const fetchMock = setup(EMPLOYEE_M5_PERMISSIONS);
    expect(await screen.findByText("Reports are for the shop owner")).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes("/reports/"))).toBe(false);
  });

  it("shows the permission-denied state when the API answers 403", async () => {
    startSession(makeSession());
    const queryClient = makeTestQueryClient();
    const membership = makeMembership({ shopId: SHOP_ID, permissions: OWNER_M5_PERMISSIONS });
    queryClient.setQueryData(authKeys.memberships(), [membership]);
    stubApi({
      "GET /me/memberships": () => jsonResponse({ data: [membership] }),
      [`GET ${BASE}/sales`]: () => errorResponse(403, "forbidden", "No."),
    });
    renderWithAppProviders(<ReportsView shopId={SHOP_ID} />, { queryClient });
    expect(await screen.findByText("You don't have access to this")).toBeInTheDocument();
  });
});
