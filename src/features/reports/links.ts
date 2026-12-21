import type { Route } from "next";

/** /business/[shopId]/reports (report.view, owner). */
export const reportsHref = (shopId: string) => `/business/${shopId}/reports` as Route;
