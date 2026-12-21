import { Scale, Store } from "lucide-react";
import type { Metadata } from "next";

import { ComingSoon } from "@/components/layout/coming-soon";
import { PublicPageHero } from "@/components/site/public-page-hero";
import { PinCodeForm } from "@/features/shops/components/pin-code-form";

export const metadata: Metadata = {
  title: "Find shops",
  description: "Find AVENZA shops near your PIN code.",
};

export default function ShopsPage() {
  return (
    <>
      <PublicPageHero
        eyebrow="Shops"
        title="Find shops near you"
        description="Save your PIN code now. When the marketplace opens, the shops around it appear here with their products and prices."
      >
        <div className="max-w-xl card-surface p-4 sm:p-5">
          <PinCodeForm />
        </div>
      </PublicPageHero>
      <div className="max-w-wrap mt-10 grid gap-5 container-px md:grid-cols-2">
        <ComingSoon
          icon={Store}
          title="Shop directory"
          description="Participating shops by PIN code, with address, location and what they sell."
          plannedFor="Arrives with the customer marketplace (milestone 6)."
        />
        <ComingSoon
          icon={Scale}
          title="Compare prices"
          description="Search a product and see its price and stock at every shop near you."
          plannedFor="Arrives with the customer marketplace (milestone 6)."
        />
      </div>
    </>
  );
}
