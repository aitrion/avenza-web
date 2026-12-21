import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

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
import { navigationState, resetNavigationMock } from "@/test/next-navigation";
import { jsonResponse, makeTestQueryClient } from "@/test/render";
import { SHOP_ID } from "@/test/shop-fixtures";

import type { Employee, PermissionOption } from "../schemas";
import { EmployeeDetail } from "./employee-detail";
import { EmployeesList } from "./employees-list";

vi.mock("next/navigation", () => import("@/test/next-navigation"));

const OWNER_PERMISSIONS = ["shop.view", "staff.view", "staff.manage"];
const EMPLOYEE_ID = "665f1c2a9b1e8a00bbbbbbbb";

const OPTIONS: PermissionOption[] = [
  {
    key: "customer.create",
    label: "Add customers",
    description: "Create shop customers while billing.",
    defaultOn: true,
  },
  {
    key: "bill.discount",
    label: "Give discounts",
    description: "Apply a discount on a bill.",
    defaultOn: false,
  },
];

function makeEmployee(overrides: Partial<Employee> = {}): Employee {
  return {
    membershipId: EMPLOYEE_ID,
    userId: "665f1c2a9b1e8a00cccccccc",
    name: "Ravi Kumar",
    email: "ravi@example.com",
    phone: "+919876543210",
    role: "employee",
    status: "active",
    permissions: ["shop.view", "bill.create", "customer.create"],
    overrides: { grant: [], revoke: [] },
    invitedAt: "2026-12-01T10:00:00Z",
    joinedAt: "2026-12-02T10:00:00Z",
    ...overrides,
  };
}

const OWNER = makeEmployee({
  membershipId: "665f1c2a9b1e8a00dddddddd",
  name: "Mohan Sharma",
  email: "mohan@example.com",
  role: "owner",
});

function setup(
  ui: React.ReactElement,
  permissions: string[],
  employees: Employee[] = [OWNER, makeEmployee()],
) {
  startSession(makeSession());
  const queryClient = makeTestQueryClient();
  const membership = makeMembership({ shopId: SHOP_ID, permissions });
  queryClient.setQueryData(authKeys.memberships(), [membership]);
  // The server's list, updated by writes so background refetches agree.
  let list = employees;
  const replace = (employee: Employee) => {
    list = list.map((item) => (item.membershipId === employee.membershipId ? employee : item));
    return jsonResponse({ data: employee });
  };
  const fetchMock = stubApi({
    "GET /me/memberships": () => jsonResponse({ data: [membership] }),
    [`GET /shops/${SHOP_ID}/employees`]: () => jsonResponse({ data: list }),
    [`GET /shops/${SHOP_ID}/employees/permission-options`]: () => jsonResponse({ data: OPTIONS }),
    [`POST /shops/${SHOP_ID}/employees`]: (_url, init) => {
      const body = JSON.parse(String(init?.body)) as { name: string; email: string };
      return jsonResponse(
        { data: makeEmployee({ ...body, membershipId: "new", status: "invited", joinedAt: null }) },
        { status: 201 },
      );
    },
    [`PATCH /shops/${SHOP_ID}/employees/${EMPLOYEE_ID}`]: () =>
      replace(
        makeEmployee({
          permissions: ["shop.view", "bill.create", "bill.discount"],
          overrides: { grant: ["bill.discount"], revoke: ["customer.create"] },
        }),
      ),
    [`POST /shops/${SHOP_ID}/employees/${EMPLOYEE_ID}/disable`]: () =>
      replace(makeEmployee({ status: "disabled" })),
  });
  renderWithAppProviders(ui, { queryClient });
  return fetchMock;
}

beforeEach(() => {
  resetNavigationMock();
  resetSessionStore();
  resetSessionModule();
  resetAuthBridge();
  navigationState.params = { shopId: SHOP_ID };
});

describe("EmployeesList", () => {
  it("is hidden from a member without staff.view", async () => {
    setup(<EmployeesList shopId={SHOP_ID} />, ["shop.view"]);
    expect(await screen.findByText("You can't see this shop's employees")).toBeInTheDocument();
  });

  it("lists the team, keeps owners read-only and hides Add without staff.manage", async () => {
    setup(<EmployeesList shopId={SHOP_ID} />, ["shop.view", "staff.view"]);
    const table = await screen.findByRole("table", { name: "Employees" });
    const ownerRow = within(table).getByText("Mohan Sharma").closest("tr");
    expect(ownerRow).not.toBeNull();
    expect(within(ownerRow as HTMLElement).getByText("Not editable")).toBeInTheDocument();
    expect(within(table).getByRole("link", { name: "Ravi Kumar" })).toHaveAttribute(
      "href",
      `/business/${SHOP_ID}/employees/${EMPLOYEE_ID}`,
    );
    expect(screen.queryByRole("button", { name: "Add employee" })).not.toBeInTheDocument();
  });

  it("filters by status on the server", async () => {
    const fetchMock = setup(<EmployeesList shopId={SHOP_ID} />, OWNER_PERMISSIONS);
    const user = userEvent.setup();
    await screen.findByRole("table", { name: "Employees" });
    await user.click(screen.getByRole("button", { name: "Invited" }));
    await waitFor(() =>
      expect(fetchMock.mock.calls.some(([input]) => String(input).includes("status=invited"))).toBe(
        true,
      ),
    );
  });

  it("invites an employee with only the changed permissions as overrides", async () => {
    const fetchMock = setup(<EmployeesList shopId={SHOP_ID} />, OWNER_PERMISSIONS);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Add employee" }));
    const dialog = await screen.findByRole("dialog");

    await user.click(within(dialog).getByRole("button", { name: "Send invitation" }));
    expect(await within(dialog).findByText("Enter the employee's full name.")).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText(/^Full name/), "Sita Devi");
    await user.type(within(dialog).getByLabelText(/^Email/), "sita@example.com");
    await user.click(await within(dialog).findByRole("switch", { name: /Give discounts/ }));
    await user.click(within(dialog).getByRole("button", { name: "Send invitation" }));

    await waitFor(() =>
      expect(callsTo(fetchMock, `POST /shops/${SHOP_ID}/employees`)).toHaveLength(1),
    );
    expect(sentJson(callsTo(fetchMock, `POST /shops/${SHOP_ID}/employees`)[0])).toEqual({
      name: "Sita Devi",
      email: "sita@example.com",
      overrides: { grant: ["bill.discount"], revoke: [] },
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});

describe("EmployeeDetail", () => {
  it("saves the toggles as the complete override set", async () => {
    const fetchMock = setup(
      <EmployeeDetail shopId={SHOP_ID} membershipId={EMPLOYEE_ID} />,
      OWNER_PERMISSIONS,
    );
    const user = userEvent.setup();
    const save = await screen.findByRole("button", { name: "Save permissions" });
    expect(save).toBeDisabled();

    await user.click(screen.getByRole("switch", { name: /Add customers/ }));
    await user.click(screen.getByRole("switch", { name: /Give discounts/ }));
    await user.click(save);

    await waitFor(() =>
      expect(callsTo(fetchMock, `PATCH /shops/${SHOP_ID}/employees/${EMPLOYEE_ID}`)).toHaveLength(
        1,
      ),
    );
    expect(
      sentJson(callsTo(fetchMock, `PATCH /shops/${SHOP_ID}/employees/${EMPLOYEE_ID}`)[0]),
    ).toEqual({ overrides: { grant: ["bill.discount"], revoke: ["customer.create"] } });
  });

  it("disables an employee after confirmation", async () => {
    const fetchMock = setup(
      <EmployeeDetail shopId={SHOP_ID} membershipId={EMPLOYEE_ID} />,
      OWNER_PERMISSIONS,
    );
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Disable" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("Disable Ravi Kumar?")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Disable" }));

    await waitFor(() =>
      expect(
        callsTo(fetchMock, `POST /shops/${SHOP_ID}/employees/${EMPLOYEE_ID}/disable`),
      ).toHaveLength(1),
    );
    expect(await screen.findByText("This employee is disabled")).toBeInTheDocument();
  });

  it("shows an owner read-only", async () => {
    setup(<EmployeeDetail shopId={SHOP_ID} membershipId={OWNER.membershipId} />, OWNER_PERMISSIONS);
    expect(await screen.findByText("Owners have every permission")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Disable" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save permissions" })).not.toBeInTheDocument();
  });
});
