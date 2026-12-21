import { addEmployeeFormSchema, employeeSchema } from "./schemas";

describe("employee schemas", () => {
  it("parses an employee and nulls missing optional fields", () => {
    const employee = employeeSchema.parse({
      membershipId: "m1",
      name: "Ravi",
      email: "ravi@example.com",
      role: "employee",
      status: "invited",
      permissions: ["shop.view"],
      overrides: { grant: [], revoke: [] },
      invitedAt: "2026-12-01T10:00:00Z",
    });
    expect(employee.userId).toBeNull();
    expect(employee.phone).toBeNull();
    expect(employee.joinedAt).toBeNull();
  });

  it("requires a name and an email; phone is optional and normalised", () => {
    const empty = addEmployeeFormSchema.safeParse({ name: "", email: "", phone: "" });
    expect(empty.success).toBe(false);
    expect(empty.error?.issues.map((issue) => issue.path[0])).toEqual(["name", "email"]);

    const ok = addEmployeeFormSchema.parse({
      name: " Ravi Kumar ",
      email: "ravi@example.com",
      phone: "98765 43210",
    });
    expect(ok).toEqual({ name: "Ravi Kumar", email: "ravi@example.com", phone: "9876543210" });
  });
});
