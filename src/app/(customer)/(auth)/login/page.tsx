import type { Metadata } from "next";

import { AuthCard } from "@/features/auth/components/auth-card";
import { authPageQuery } from "@/features/auth/components/auth-links";
import { GuestOnly } from "@/features/auth/components/guest-only";
import { LoginForm } from "@/features/auth/components/login-form";
import { firstParam } from "@/lib/search-params";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to AVENZA with your email or phone number.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const from = firstParam(params.from) ?? null;
  return (
    <AuthCard
      title="Welcome back"
      subtitle="Customers, shop owners, employees and admins all sign in here."
      tab="login"
      tabQuery={authPageQuery({ from })}
    >
      <GuestOnly from={from}>
        <LoginForm
          from={from}
          defaultIdentifier={firstParam(params.identifier) ?? ""}
          passwordReset={firstParam(params.reset) === "1"}
        />
      </GuestOnly>
    </AuthCard>
  );
}
