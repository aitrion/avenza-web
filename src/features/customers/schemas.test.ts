import { makeShopCustomer } from "@/test/billing-fixtures";

import {
  customerFormSchema,
  formatPhone,
  isCompletePhone,
  shopCustomerSchema,
  toCreateCustomerBody,
  toUpdateCustomerBody,
} from "./schemas";

const FORM = { name: "Meena Gupta", phone: "", email: "", address: "", gstin: "", notes: "" };

describe("customer schemas", () => {
  it("parses a shop customer, defaulting missing nullables", () => {
    const { email: _email, ...rest } = makeShopCustomer();
    const customer = shopCustomerSchema.parse(rest);
    expect(customer.email).toBeNull();
    expect(customer.hasAvenzaAccount).toBe(true);
  });

  it("validates the form: name required, phone and GSTIN formats", () => {
    expect(customerFormSchema.safeParse({ ...FORM, name: "M" }).success).toBe(false);
    expect(customerFormSchema.safeParse({ ...FORM, phone: "12345" }).success).toBe(false);
    expect(customerFormSchema.safeParse({ ...FORM, gstin: "bad" }).success).toBe(false);
    const ok = customerFormSchema.parse({
      ...FORM,
      phone: "98111 22233",
      gstin: "27abcde1234f1z5",
    });
    expect(ok.phone).toBe("9811122233");
    expect(ok.gstin).toBe("27ABCDE1234F1Z5");
  });

  it("leaves blank optional fields out of a create body", () => {
    const values = customerFormSchema.parse({ ...FORM, phone: "9811122233" });
    expect(toCreateCustomerBody(values)).toEqual({ name: "Meena Gupta", phone: "9811122233" });
  });

  it("sends only changed fields on update, null to clear, phone compared by number", () => {
    const customer = makeShopCustomer();
    const values = customerFormSchema.parse({
      name: "Meena Gupta",
      phone: "9811122233",
      email: "meena@example.com",
      address: "",
      gstin: "",
      notes: "",
    });
    expect(toUpdateCustomerBody(values, customer)).toEqual({
      email: "meena@example.com",
      address: null,
    });
  });

  it("formats and recognises phone numbers", () => {
    expect(formatPhone("+919811122233")).toBe("+91 98111 22233");
    expect(formatPhone(null)).toBe("");
    expect(isCompletePhone("98111 22233")).toBe(true);
    expect(isCompletePhone("98111")).toBe(false);
  });
});
