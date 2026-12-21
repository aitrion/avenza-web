import type { Metadata } from "next";
import type { ReactNode } from "react";

import { BusinessShell } from "./_components/business-shell";

export const metadata: Metadata = {
  title: { default: "AVENZA Business", template: "%s · AVENZA Business" },
  robots: { index: false, follow: false },
};

/** Business dashboard shell: sidebar on laptops, bottom bar on phones and tablets. */
export default function BusinessLayout({ children }: { children: ReactNode }) {
  return <BusinessShell>{children}</BusinessShell>;
}
