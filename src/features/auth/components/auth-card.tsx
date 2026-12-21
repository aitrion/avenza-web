import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface AuthCardProps {
  title: string;
  subtitle?: ReactNode;
  /** Show the Sign in / Register tabs (jai-mata-di TabSwitcher), with this one active. */
  tab?: "login" | "register";
  /** Carried across the tabs so a return path survives switching. */
  tabQuery?: string;
  children: ReactNode;
  footer?: ReactNode;
}

/** The centred auth card: underlined heading, optional tabs, padded body. */
export function AuthCard({ title, subtitle, tab, tabQuery = "", children, footer }: AuthCardProps) {
  return (
    <div className="w-full max-w-xl">
      <div className="mb-8 text-center">
        <h1 className="heading-underline heading-underline-center text-h1">{title}</h1>
        {subtitle ? <p className="mt-6 text-muted-foreground">{subtitle}</p> : null}
      </div>
      <div className="overflow-hidden card-surface">
        {tab ? (
          <nav
            aria-label="Sign in or register"
            className="flex border-b border-border bg-surface-2"
          >
            <AuthTab href={`/login${tabQuery}` as Route} active={tab === "login"}>
              Sign in
            </AuthTab>
            <AuthTab href={`/register${tabQuery}` as Route} active={tab === "register"}>
              Register
            </AuthTab>
          </nav>
        ) : null}
        <div className="p-6 sm:p-8">{children}</div>
      </div>
      {footer ? (
        <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div>
      ) : null}
    </div>
  );
}

function AuthTab({
  href,
  active,
  children,
}: {
  href: Route;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex min-h-14 flex-1 items-center justify-center px-6 text-sm font-semibold transition-colors",
        active ? "bg-card text-primary-dark" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
      {active ? (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-0.5 bg-linear-to-r from-brand-secondary to-primary"
        />
      ) : null}
    </Link>
  );
}

/** Small round icon above a step heading (verify email, reset password). */
export function AuthStepIcon({ children }: { children: ReactNode }) {
  return (
    <span className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-linear-to-br from-primary to-primary-dark text-white shadow-brand">
      {children}
    </span>
  );
}
