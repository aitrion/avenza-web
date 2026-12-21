import type { ReactNode } from "react";

import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { LocationStoreProvider } from "@/stores/location-store";

/** Public site and customer area: sticky header, page, footer (jai-mata-di chrome). */
export default function CustomerLayout({ children }: { children: ReactNode }) {
  return (
    <LocationStoreProvider>
      <div className="flex min-h-dvh flex-col">
        <SiteHeader />
        <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <SiteFooter />
      </div>
    </LocationStoreProvider>
  );
}
