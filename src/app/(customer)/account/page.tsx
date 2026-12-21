"use client";

import {
  BadgeCheck,
  BookOpenCheck,
  LayoutDashboard,
  Package,
  ReceiptText,
  Store,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { CardTitle, DashCard, DashboardHero, ShortcutTile } from "@/components/dashboard";
import { StatusBadge } from "@/components/data/status-badge";
import { LoadingState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { ChangePasswordForm } from "@/features/auth/components/change-password-form";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { useMe, useMemberships } from "@/features/auth/hooks";
import { getHomePath } from "@/features/auth/routing";
import type { User } from "@/features/auth/schemas";
import { firstName, formatLongDate, formatToday } from "@/lib/format/date";

/**
 * Customer account placeholder (M1): profile from GET /me, change password and
 * sign out, in the CustomerDashboard layout. Bills, khata and orders arrive in M6.
 */
export default function AccountPage() {
  const me = useMe();
  const memberships = useMemberships();

  if (!me.data) return <LoadingState label="Loading your account…" rows={6} />;
  const user = me.data;
  const home = getHomePath(user, memberships.data ?? null);
  const hasDashboard = home !== "/account";

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHero
        eyebrow={formatToday()}
        title={`Namaste, ${firstName(user.name) || "there"}`}
        subtitle={user.email}
        actions={
          <>
            <Button asChild variant="white">
              <Link href="/shops">
                <Store aria-hidden="true" />
                Find shops
              </Link>
            </Button>
            {hasDashboard ? (
              <Button asChild variant="glass">
                <Link href={home}>
                  <LayoutDashboard aria-hidden="true" />
                  {home.startsWith("/platform-admin") ? "Admin dashboard" : "Business dashboard"}
                </Link>
              </Button>
            ) : null}
          </>
        }
      />

      <section aria-label="Coming to your account" className="grid grid-cols-3 gap-2 sm:gap-3">
        <ShortcutTile title="Bills" meta="From every shop" icon={ReceiptText} tone="violet" />
        <ShortcutTile title="Khata" meta="Balance per shop" icon={BookOpenCheck} tone="amber" />
        <ShortcutTile title="Orders" meta="Track pickups" icon={Package} tone="emerald" />
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_1.35fr]">
        <DashCard aria-labelledby="profile-title" delay={80}>
          <CardTitle id="profile-title" title="Profile" hint="Your AVENZA account details" />
          <ProfileDetails user={user} />
        </DashCard>

        <DashCard aria-labelledby="security-title" delay={140} id="security">
          <CardTitle
            id="security-title"
            title="Password and sign-in"
            hint="Changing your password signs out your other devices."
          />
          <div className="mt-5">
            <ChangePasswordForm />
          </div>
          <div className="mt-6 flex flex-col gap-3 border-t border-border pt-5 sm:flex-row">
            <SignOutButton />
            <SignOutButton everywhere variant="ghost" />
          </div>
        </DashCard>
      </div>
    </div>
  );
}

function ProfileDetails({ user }: { user: User }) {
  const rows: ReadonlyArray<{ label: string; value: ReactNode }> = [
    { label: "Name", value: user.name || "Not set" },
    {
      label: "Email",
      value: (
        <span className="flex flex-wrap items-center gap-2">
          <span className="break-all">{user.email}</span>
          {user.emailVerified ? (
            <StatusBadge tone="success" icon={BadgeCheck}>
              Verified
            </StatusBadge>
          ) : (
            <StatusBadge tone="warning">Not verified</StatusBadge>
          )}
        </span>
      ),
    },
    { label: "Mobile number", value: user.phone ?? "Not added" },
    { label: "Member since", value: formatLongDate(user.createdAt) || "—" },
  ];
  return (
    <dl className="mt-4 divide-y divide-slate-100">
      {rows.map((row) => (
        <div
          key={row.label}
          className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-center sm:gap-4"
        >
          <dt className="w-36 shrink-0 text-sm text-muted-foreground">{row.label}</dt>
          <dd className="min-w-0 text-sm font-medium text-foreground">{row.value}</dd>
        </div>
      ))}
      {user.platformRole === "super_admin" ? (
        <div className="py-3">
          <StatusBadge tone="info">Platform administrator</StatusBadge>
        </div>
      ) : null}
    </dl>
  );
}
