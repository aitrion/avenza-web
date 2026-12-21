import type { Metadata } from "next";

import { AuthCard } from "@/features/auth/components/auth-card";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";
import { firstParam } from "@/lib/search-params";

export const metadata: Metadata = { title: "Forgot password" };

export default async function ForgotPasswordPage({ searchParams }: PageProps<"/forgot-password">) {
  const params = await searchParams;
  return (
    <AuthCard title="Forgot your password?" subtitle="We'll help you choose a new one.">
      <ForgotPasswordForm defaultEmail={firstParam(params.email) ?? ""} />
    </AuthCard>
  );
}
