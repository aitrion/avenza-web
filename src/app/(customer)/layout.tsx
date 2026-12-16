import type { ReactNode } from "react";

import { LocationStoreProvider } from "@/stores/location-store";

import { CustomerBottomNav } from "./_components/customer-bottom-nav";
import { CustomerHeader } from "./_components/customer-header";

/** Customer marketplace shell, mobile-first. */
export default function CustomerLayout({ children }: { children: ReactNode }) {
  return (
    <LocationStoreProvider>
      <div className="flex min-h-dvh flex-col">
        <CustomerHeader />
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-28 outline-none md:pb-10"
        >
          {children}
        </main>
        <footer className="mx-auto hidden w-full max-w-6xl px-4 pb-6 text-sm text-muted-foreground md:block">
          © AVENZA
        </footer>
        <CustomerBottomNav />
      </div>
    </LocationStoreProvider>
  );
}
