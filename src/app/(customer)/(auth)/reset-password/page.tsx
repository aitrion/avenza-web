import type { Metadata } from "next";

import { AuthCard } from "@/features/auth/components/auth-card";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";
import { firstParam } from "@/lib/search-params";

export const metadata: Metadata = {
  title: "Choose a new password",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const params = await searchParams;
  const email = firstParam(params.email) ?? "";
  return (
    <AuthCard
      title="Choose a new password"
      subtitle={
        email
          ? `Enter the 6-digit code we sent to ${email} and your new password.`
          : "Enter the 6-digit code from your email and your new password."
      }
      footer="Updating your password signs you out on every device."
    >
      <ResetPasswordForm defaultEmail={email} codeSent={firstParam(params.sent) === "1"} />
    </AuthCard>
  );
}
