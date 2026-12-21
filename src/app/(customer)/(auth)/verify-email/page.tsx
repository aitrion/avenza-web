import type { Metadata } from "next";

import { AuthCard } from "@/features/auth/components/auth-card";
import { GuestOnly } from "@/features/auth/components/guest-only";
import { VerifyEmailForm } from "@/features/auth/components/verify-email-form";
import { firstParam } from "@/lib/search-params";

export const metadata: Metadata = {
  title: "Verify your email",
  robots: { index: false, follow: false },
};

export default async function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
  const params = await searchParams;
  const from = firstParam(params.from) ?? null;
  return (
    <AuthCard title="Verify your email" subtitle="One last step before you can sign in.">
      <GuestOnly from={from}>
        <VerifyEmailForm
          defaultEmail={firstParam(params.email) ?? ""}
          codeSent={firstParam(params.sent) === "1"}
          from={from}
        />
      </GuestOnly>
    </AuthCard>
  );
}
