"use client";

import { BadgeCheck, UserRound } from "lucide-react";

import { CardTitle, DashCard } from "@/components/dashboard";
import { StatusBadge } from "@/components/data/status-badge";
import { PageHeader } from "@/components/layout/page-header";
import { LoadingState } from "@/components/states";
import { ChangePasswordForm } from "@/features/auth/components/change-password-form";
import { ProfileForm } from "@/features/auth/components/profile-form";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { useMe } from "@/features/auth/hooks";
import type { User } from "@/features/auth/schemas";
import { formatLongDate } from "@/lib/format/date";
import { useLocationStore } from "@/stores/location-store";

/**
 * /account/profile: name, phone and saved PIN code (PATCH /me), the email
 * (read-only), change password and sign out.
 */
export function ProfilePage() {
  const me = useMe();
  const setPinCode = useLocationStore((state) => state.setPinCode);
  const clearPinCode = useLocationStore((state) => state.clearPinCode);

  if (!me.data) return <LoadingState label="Loading your profile…" rows={6} />;
  const user = me.data;

  /** The saved PIN code also becomes this device's PIN code for shop discovery. */
  function onSaved(saved: User) {
    if (saved.savedPinCode) setPinCode(saved.savedPinCode);
    else if (user.savedPinCode) clearPinCode();
  }

  return (
    <div className="space-y-5">
      <PageHeader
        icon={UserRound}
        title="Profile"
        description="Your AVENZA account details and sign-in."
      />
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <DashCard aria-labelledby="profile-details-title">
          <CardTitle
            id="profile-details-title"
            title="Your details"
            hint={`Member since ${formatLongDate(user.createdAt) || "—"}`}
          />
          {user.emailVerified ? (
            <p className="mt-3">
              <StatusBadge tone="success" icon={BadgeCheck}>
                Email verified
              </StatusBadge>
            </p>
          ) : (
            <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-700">
              <StatusBadge tone="warning">Email not verified</StatusBadge>
              Verify it to order and to see your bills and khata.
            </p>
          )}
          <div className="mt-5">
            <ProfileForm user={user} withPinCode onSaved={onSaved} />
          </div>
        </DashCard>

        <DashCard aria-labelledby="security-title" id="security">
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
