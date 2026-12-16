import type { Metadata } from "next";
import type { ReactNode } from "react";

import { PlatformAdminShell } from "./_components/platform-admin-shell";

export const metadata: Metadata = {
  title: { default: "AVENZA Platform Admin", template: "%s · AVENZA Platform Admin" },
  robots: { index: false, follow: false },
};

/** Super Admin console shell. Visually labelled so it is never confused with a shop's business area. */
export default function PlatformAdminLayout({ children }: { children: ReactNode }) {
  return <PlatformAdminShell>{children}</PlatformAdminShell>;
}
