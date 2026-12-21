import {
  makeEmployeesReport,
  makeInventoryReport,
  makeKhataReport,
  makePaymentsReport,
  makeProductsReport,
  makeSalesReport,
  makeTaxReport,
} from "@/test/report-fixtures";

import {
  fallbackCsvName,
  REPORT_SCHEMAS,
  reportParams,
  salesReportSchema,
  type ReportKind,
} from "./schemas";

const FIXTURES: Record<ReportKind, unknown> = {
  sales: makeSalesReport(),
  products: makeProductsReport(),
  employees: makeEmployeesReport(),
  payments: makePaymentsReport(),
  tax: makeTaxReport(),
  inventory: makeInventoryReport(),
  khata: makeKhataReport(),
};

describe("report schemas (M5 contract)", () => {
  it.each(Object.keys(FIXTURES) as ReportKind[])("parses the %s fixture unchanged", (kind) => {
    expect(REPORT_SCHEMAS[kind].parse(FIXTURES[kind])).toEqual(FIXTURES[kind]);
  });

  it("keeps null cost, profit and stock value (no catalog.cost.view)", () => {
    const products = REPORT_SCHEMAS.products.parse(makeProductsReport(false));
    expect(products.rows[0]).toMatchObject({ costPaise: null, profitPaise: null });
    expect(products.totals.costPaise).toBeNull();
    const inventory = REPORT_SCHEMAS.inventory.parse(makeInventoryReport(false));
    expect(inventory.totals.stockValuePaise).toBeNull();
    expect(inventory.rows[0]?.purchasePricePaise).toBeNull();
  });

  it("rejects totals without a contract field", () => {
    const report = makeSalesReport();
    const { netPaise: _drop, ...totals } = report.totals;
    expect(salesReportSchema.safeParse({ ...report, totals }).success).toBe(false);
  });

  it("sends from/to (and groupBy for sales) but nothing for khata", () => {
    const query = { from: "2026-12-01", to: "2026-12-21", groupBy: "month" as const };
    expect(reportParams("sales", query)).toEqual({ ...query });
    expect(reportParams("tax", query)).toEqual({ from: "2026-12-01", to: "2026-12-21" });
    expect(reportParams("khata", query)).toEqual({});
  });

  it("names a CSV like the contract when the server sends no filename", () => {
    const query = { from: "2026-12-01", to: "2026-12-21" };
    expect(fallbackCsvName("sales", query, "2026-12-21")).toBe(
      "avenza-sales-2026-12-01-to-2026-12-21.csv",
    );
    expect(fallbackCsvName("khata", query, "2026-12-22")).toBe("avenza-khata-2026-12-22.csv");
  });
});
