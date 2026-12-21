"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { PageSpinner } from "@/components/states";

import { useMe, useMemberships } from "../hooks";
import { getPostLoginPath } from "../routing";
import { useSessionStatus } from "../session-store";

/**
 * For sign-in pages: a signed-in visitor is sent on to their area (or the `from`
 * page) instead of seeing the form. While the session is still being restored the
 * form is shown, so a slow network never blocks signing in.
 */
export function GuestOnly({ from, children }: { from?: string | null; children: ReactNode }) {
  const status = useSessionStatus();
  const router = useRouter();
  const me = useMe();
  const memberships = useMemberships();
  const membershipsSettled = memberships.isSuccess || memberships.isError;

  const destination =
    status === "authenticated" && me.data && membershipsSettled
      ? getPostLoginPath({ user: me.data, memberships: memberships.data ?? null, from })
      : null;

  useEffect(() => {
    if (destination) router.replace(destination);
  }, [destination, router]);

  if (status === "authenticated")
    return <PageSpinner label="You're signed in. Opening your account…" />;
  return children;
}
