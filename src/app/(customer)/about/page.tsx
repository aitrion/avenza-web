import { BookOpenCheck, ReceiptText, ShieldCheck, Store, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";

import { PublicPageHero } from "@/components/site/public-page-hero";

export const metadata: Metadata = {
  title: "About",
  description: "AVENZA connects local shops, their employees and their customers in one system.",
};

const PILLARS: ReadonlyArray<{ title: string; text: string; icon: LucideIcon }> = [
  {
    title: "Built for local shops",
    text: "Billing, inventory, khata, employees and online orders in one dashboard, priced for neighbourhood retail.",
    icon: Store,
  },
  {
    title: "One account for shoppers",
    text: "Customers register once and see their bills and khata balances from every shop they buy from.",
    icon: ReceiptText,
  },
  {
    title: "Khata, digitised",
    text: "Credit sales and part payments recorded by the shop, visible to the customer, never editable by them.",
    icon: BookOpenCheck,
  },
  {
    title: "Each shop's data is its own",
    text: "Every shop's records are isolated. Employees only see what their owner allows.",
    icon: ShieldCheck,
  },
];

export default function AboutPage() {
  return (
    <>
      <PublicPageHero
        eyebrow="About AVENZA"
        title="Retail billing and local shopping, connected"
        description="AVENZA helps local businesses run their daily operations digitally, and lets customers discover shops, browse products, place orders and track every purchase."
      />
      <section aria-label="What AVENZA does" className="max-w-wrap mt-10 container-px">
        <ul className="grid gap-5 sm:grid-cols-2">
          {PILLARS.map((pillar) => (
            <li key={pillar.title} className="flex gap-4 card-surface p-6">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-primary to-brand-secondary text-white">
                <pillar.icon aria-hidden="true" className="size-6" />
              </span>
              <div>
                <h2 className="text-lg">{pillar.title}</h2>
                <p className="mt-1 text-muted-foreground">{pillar.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
