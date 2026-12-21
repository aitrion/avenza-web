"use client";

import { LogIn } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { BrandLogo } from "@/components/brand/brand-logo";
import { ErrorState, PageSpinner, PermissionDeniedState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { isApiError } from "@/lib/api";

import { decideAccess, type GuardRequirement } from "../guard";
import { useMe, useMemberships } from "../hooks";
import { restoreSession } from "../session";
import { useSessionStatus } from "../session-store";

const DENIED_COPY = {
  "not-super-admin": {
    title: "This area is for AVENZA administrators",
    description: "Your account doesn't have platform admin access.",
  },
  "no-membership": {
    title: "You're not part of a shop yet",
    description:
      "The business area opens once a shop owner or the AVENZA team invites you. Check your email for an invitation.",
  },
} as const;

interface RequireAuthProps {
  requirement: GuardRequirement;
  children: ReactNode;
  /**
   * Wrap the waiting/denied states in a minimal branded page. Use for whole-area
   * guards (business, platform admin); leave off inside an existing page layout.
   */
  fullPage?: boolean;
}

/**
 * Client-side guard for an area: shows the shared loading, error and
 * permission-denied states, and sends signed-out users to /login?from=….
 * Usability only: the backend enforces every request.
 */
export function RequireAuth({ requirement, children, fullPage = false }: RequireAuthProps) {
  const status = useSessionStatus();
  const pathname = usePathname();
  const router = useRouter();
  const me = useMe();
  const memberships = useMemberships({ enabled: requirement !== "signed-in" });

  const decision = decideAccess({
    requirement,
    status,
    pathname,
    user: { data: me.data, error: me.error },
    memberships: { data: memberships.data, error: memberships.error },
  });

  const redirectTo = decision.kind === "redirect" ? decision.to : null;
  useEffect(() => {
    if (redirectTo) router.replace(redirectTo);
  }, [redirectTo, router]);

  if (decision.kind === "allowed") return children;

  let body: ReactNode;
  switch (decision.kind) {
    case "loading":
      body = <PageSpinner label={decision.label} />;
      break;
    case "redirect":
      body = <PageSpinner label="Taking you to sign in…" />;
      break;
    case "unavailable":
      body = (
        <ErrorState
          title="We couldn't check your session"
          message="AVENZA is not reachable right now. Check your connection and try again."
          onRetry={() => void restoreSession()}
        />
      );
      break;
    case "error": {
      const { error } = decision;
      body = (
        <ErrorState
          title="We couldn't load your account"
          message={isApiError(error) ? error.message : undefined}
          requestId={isApiError(error) ? error.requestId : undefined}
          onRetry={() => {
            void me.refetch();
            void memberships.refetch();
          }}
          isRetrying={me.isFetching || memberships.isFetching}
        />
      );
      break;
    }
    case "denied": {
      const copy = DENIED_COPY[decision.reason];
      body = (
        <PermissionDeniedState
          title={copy.title}
          description={copy.description}
          action={
            <Button asChild>
              <Link href={decision.home}>Go to my account area</Link>
            </Button>
          }
        />
      );
      break;
    }
  }

  if (!fullPage) return <div className="mx-auto w-full max-w-xl py-6">{body}</div>;

  return (
    <div className="flex min-h-dvh flex-col bg-linear-to-b from-sky-50/60 via-slate-50 to-slate-50">
      <header className="border-b border-slate-200 bg-white/95">
        <div className="max-w-wrap flex h-16 items-center justify-between container-px">
          <Link href="/" aria-label="AVENZA home" className="rounded-xl">
            <BrandLogo />
          </Link>
          {status === "anonymous" ? (
            <Button asChild variant="outline" size="sm">
              <Link href="/login">
                <LogIn aria-hidden="true" />
                Sign in
              </Link>
            </Button>
          ) : null}
        </div>
      </header>
      <main
        id="main-content"
        tabIndex={-1}
        className="flex flex-1 items-start justify-center px-4 py-10 outline-none sm:py-16"
      >
        <div className="w-full max-w-xl">{body}</div>
      </main>
    </div>
  );
}
