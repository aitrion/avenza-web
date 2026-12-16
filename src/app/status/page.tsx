import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { BrandWordmark } from "@/components/layout/brand-wordmark";
import { PageHeader } from "@/components/layout/page-header";
import { HealthStatusCard } from "@/features/health/components/health-status-card";

export const metadata: Metadata = {
  title: "System status",
  robots: { index: false, follow: false },
};

/** Proves the foundation end to end: browser → API client → Next.js proxy → Go API. */
export default function StatusPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between gap-4 px-4">
          <Link href="/" aria-label="AVENZA home">
            <BrandWordmark />
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-10 items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Home
          </Link>
        </div>
      </header>
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-4 outline-none md:p-6"
      >
        <PageHeader
          title="System status"
          description="Live status of the AVENZA API, read through this app's /api/v1 proxy."
        />
        <HealthStatusCard />
      </main>
    </div>
  );
}
