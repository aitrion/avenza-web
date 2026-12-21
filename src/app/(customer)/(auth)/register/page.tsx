import type { Metadata } from "next";

import { AuthCard } from "@/features/auth/components/auth-card";
import { authPageQuery } from "@/features/auth/components/auth-links";
import { GuestOnly } from "@/features/auth/components/guest-only";
import { RegisterForm } from "@/features/auth/components/register-form";
import { firstParam } from "@/lib/search-params";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Create a free AVENZA account to keep bills and khata from every shop in one place.",
};

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const params = await searchParams;
  const from = firstParam(params.from) ?? null;
  return (
    <AuthCard
      title="Create your account"
      subtitle="One account for every shop you buy from. We'll email you a code to confirm it."
      tab="register"
      tabQuery={authPageQuery({ from })}
      footer="Shop owners and employees don't register here: your invitation email has a link to set your password."
    >
      <GuestOnly from={from}>
        <RegisterForm from={from} />
      </GuestOnly>
    </AuthCard>
  );
}
