import type { Metadata } from "next";

import { AuthCard } from "@/features/auth/components/auth-card";
import { InvitationView } from "@/features/auth/components/invitation-view";

export const metadata: Metadata = {
  title: "Your invitation",
  robots: { index: false, follow: false },
  // The token is a secret: never send it to other sites in the Referer header.
  referrer: "no-referrer",
};

export default async function InvitePage({ params }: PageProps<"/invite/[token]">) {
  const { token } = await params;
  return (
    <AuthCard title="Join your shop on AVENZA" subtitle="Accept the invitation to start working.">
      <InvitationView token={token} />
    </AuthCard>
  );
}
