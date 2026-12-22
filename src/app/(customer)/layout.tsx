import type { ReactNode } from "react";

import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { CartStoreProvider } from "@/stores/cart-store";
import { LocationStoreProvider } from "@/stores/location-store";

/**
 * Public site and customer area: sticky header, page, footer (jai-mata-di chrome).
 * The PIN code and the cart are small client stores shared by the header and pages.
 */
export default function CustomerLayout({ children }: { children: ReactNode }) {
  return (
    <LocationStoreProvider>
      <CartStoreProvider>
        <div className="flex min-h-dvh flex-col">
          <SiteHeader />
          <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
            {children}
          </main>
          <SiteFooter />
        </div>
      </CartStoreProvider>
    </LocationStoreProvider>
  );
}
