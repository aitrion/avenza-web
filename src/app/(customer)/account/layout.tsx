import type { Metadata } from "next";
import type { ReactNode } from "react";

import { RequireAuth } from "@/features/auth/components/require-auth";

import { AccountShell } from "./_components/account-shell";

export const metadata: Metadata = {
  title: "My account",
  robots: { index: false, follow: false },
};

/** /account needs a signed-in user (any role). Usability only: the API enforces. */
export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAuth requirement="signed-in">
      <AccountShell>{children}</AccountShell>
    </RequireAuth>
  );
}
