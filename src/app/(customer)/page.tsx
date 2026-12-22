import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  Boxes,
  CheckCircle2,
  MapPin,
  ReceiptText,
  ScanBarcode,
  ShoppingBag,
  Store,
  UserCog,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { HomePinSearch } from "@/features/shops/components/home-pin-search";

const STEPS: ReadonlyArray<{ title: string; text: string; icon: LucideIcon }> = [
  {
    title: "Enter your PIN code",
    text: "See the shops around you that are on AVENZA, with their address and what they sell.",
    icon: MapPin,
  },
  {
    title: "Browse and compare",
    text: "Search products, check prices and availability, and compare the same item across shops.",
    icon: ShoppingBag,
  },
  {
    title: "Order and pick up",
    text: "Order from one shop, pay the shop by UPI or cash, and pick it up. Every bill lands in your account.",
    icon: ReceiptText,
  },
];

const OWNER_FEATURES: ReadonlyArray<{
  title: string;
  text: string;
  icon: LucideIcon;
  tone: string;
}> = [
  {
    title: "Fast billing",
    text: "Search or scan products, take cash, UPI or card, and print A4 GST invoices.",
    icon: ScanBarcode,
    tone: "from-sky-500 to-cyan-500",
  },
  {
    title: "Inventory",
    text: "Stock that updates with every bill, stock-in records and low-stock alerts.",
    icon: Boxes,
    tone: "from-cyan-500 to-teal-500",
  },
  {
    title: "Khata book",
    text: "Credit sales, part payments and every customer's balance, always up to date.",
    icon: BookOpenCheck,
    tone: "from-teal-500 to-sky-600",
  },
  {
    title: "Employees",
    text: "Give each employee their own login and control exactly what they can do.",
    icon: UserCog,
    tone: "from-sky-600 to-indigo-500",
  },
  {
    title: "Online orders",
    text: "Take orders from customers near you. They pay you directly by UPI, bank transfer or cash.",
    icon: ShoppingBag,
    tone: "from-indigo-500 to-sky-500",
  },
  {
    title: "Reports",
    text: "Daily and monthly sales, best sellers, payments and pending khata.",
    icon: BarChart3,
    tone: "from-sky-500 to-teal-500",
  },
];

const CUSTOMER_PERKS = [
  "Bills from every shop in one place",
  "Your khata balance at each shop",
  "Order online, pick up in store",
];

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section aria-labelledby="home-hero-title" className="relative overflow-hidden hero-gradient">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 size-80 rounded-full bg-primary/5 blur-3xl" />
          <div className="absolute -bottom-40 -left-40 size-80 rounded-full bg-brand-secondary/5 blur-3xl" />
        </div>
        <div className="relative max-w-wrap container-px py-12 sm:py-16 md:py-20 lg:py-28">
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-12">
            <div className="text-center lg:text-left">
              <p className="inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-sm font-semibold text-accent-foreground">
                <Store aria-hidden="true" className="size-4" />
                Local shops, one account
              </p>
              <h1
                id="home-hero-title"
                className="heading-underline heading-underline-center mt-5 text-hero text-balance lg:heading-underline-start"
              >
                Your local shops, online
              </h1>
              <p className="mx-auto mt-8 max-w-2xl text-lg leading-relaxed text-muted-foreground sm:text-xl lg:mx-0">
                Find shops near you, compare prices, order for pickup and keep every bill and khata
                balance in one AVENZA account.
              </p>

              <div className="mx-auto mt-8 max-w-xl card-surface p-4 text-left sm:p-5 lg:mx-0">
                <HomePinSearch />
              </div>

              <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm font-semibold text-foreground lg:justify-start">
                {CUSTOMER_PERKS.map((perk) => (
                  <li key={perk} className="flex items-center gap-2">
                    <CheckCircle2
                      aria-hidden="true"
                      className="size-5 shrink-0 text-success-strong"
                    />
                    {perk}
                  </li>
                ))}
              </ul>
            </div>

            <HeroIllustration />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section
        aria-labelledby="how-title"
        className="max-w-wrap mt-12 container-px sm:mt-16 md:mt-20"
      >
        <div className="mb-12 text-center">
          <h2 id="how-title" className="heading-underline heading-underline-center text-h2">
            How it works
          </h2>
          <p className="mx-auto mt-6 max-w-2xl text-muted-foreground sm:text-lg">
            Three steps from your PIN code to your shopping bag.
          </p>
        </div>
        <ol className="grid gap-5 sm:grid-cols-3 sm:gap-6">
          {STEPS.map((step, index) => (
            <li key={step.title} className="relative card-surface p-6 sm:p-7">
              <span
                className="absolute top-5 right-5 text-4xl font-extrabold text-slate-100"
                aria-hidden="true"
              >
                {index + 1}
              </span>
              <span className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-linear-to-br from-primary to-brand-secondary text-white shadow-md">
                <step.icon aria-hidden="true" className="size-7" />
              </span>
              <h3 className="text-lg">
                <span className="sr-only">Step {index + 1}: </span>
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                {step.text}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* For shop owners */}
      <section
        aria-labelledby="owners-title"
        className="mt-16 bg-linear-to-br from-surface-2 to-white py-12 sm:mt-20 sm:py-16 md:mt-24 md:py-20"
      >
        <div className="max-w-wrap container-px">
          <div className="grid items-end gap-6 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <p className="text-sm font-semibold tracking-wider text-primary-dark uppercase">
                For shop owners
              </p>
              <h2 id="owners-title" className="heading-underline mt-2 text-h2">
                Run your whole shop from one dashboard
              </h2>
              <p className="mt-6 max-w-2xl text-muted-foreground sm:text-lg">
                Billing, stock, khata, employees and online orders, built for local retail. Your
                data stays your shop&apos;s own.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 lg:justify-end">
              <Button asChild size="lg">
                <Link href="/contact">
                  Bring your shop online
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/login">Business sign in</Link>
              </Button>
            </div>
          </div>
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {OWNER_FEATURES.map((feature) => (
              <li
                key={feature.title}
                className="group card-surface p-6 transition hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg sm:p-7"
              >
                <span
                  className={`mb-4 flex size-14 items-center justify-center rounded-2xl bg-linear-to-br ${feature.tone} text-white shadow-md transition group-hover:scale-105`}
                >
                  <feature.icon aria-hidden="true" className="size-7" />
                </span>
                <h3 className="text-lg transition-colors group-hover:text-primary-dark">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {feature.text}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* CTA */}
      <section aria-labelledby="cta-title" className="max-w-wrap mt-16 container-px sm:mt-20">
        <div className="relative overflow-hidden rounded-3xl bg-linear-to-br from-primary-dark via-primary to-primary p-8 text-white shadow-hero sm:p-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-16 size-64 rounded-full bg-white/10 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-1/4 size-56 rounded-full bg-brand-secondary/30 blur-3xl"
          />
          <div className="relative flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <h2 id="cta-title" className="text-h2 text-white">
                One account for every shop you visit
              </h2>
              <p className="mt-3 text-white sm:text-lg">
                Create a free account with your mobile number. Bills that shops make with it show up
                automatically.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="xl" variant="white">
                <Link href="/register">Create free account</Link>
              </Button>
              <Button asChild size="xl" variant="glass">
                <Link href="/login">Sign in</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

/** Decorative preview of the customer account; hidden from assistive technology. */
function HeroIllustration() {
  const rows: ReadonlyArray<{ icon: LucideIcon; title: string; meta: string; tone: string }> = [
    {
      icon: Store,
      title: "Shops near you",
      meta: "Grocery, pharmacy, stationery",
      tone: "bg-sky-100 text-sky-700",
    },
    {
      icon: ReceiptText,
      title: "Your bills",
      meta: "From every shop, in one list",
      tone: "bg-violet-100 text-violet-700",
    },
    {
      icon: Wallet,
      title: "Khata",
      meta: "Balance at each shop",
      tone: "bg-amber-100 text-amber-800",
    },
    {
      icon: ShoppingBag,
      title: "Orders",
      meta: "Ready for pickup alerts",
      tone: "bg-emerald-100 text-emerald-700",
    },
  ];
  return (
    <div aria-hidden="true" className="hidden justify-center lg:flex">
      <div className="relative w-full max-w-md">
        <div className="absolute -inset-6 rounded-[2rem] bg-linear-to-br from-primary/15 to-brand-secondary/15 blur-2xl" />
        <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-hero">
          <div className="bg-linear-to-br from-primary-dark via-primary to-primary p-6 text-white">
            <p className="text-sm">Namaste 👋</p>
            <p className="mt-1 text-2xl font-bold">Your AVENZA account</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm">
              <MapPin className="size-4" /> Shops around your PIN code
            </p>
          </div>
          <ul className="divide-y divide-slate-100 p-2">
            {rows.map((row) => (
              <li key={row.title} className="flex items-center gap-3 rounded-xl px-3 py-3">
                <span className={`flex size-10 items-center justify-center rounded-xl ${row.tone}`}>
                  <row.icon className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-foreground">{row.title}</span>
                  <span className="block text-xs text-muted-foreground">{row.meta}</span>
                </span>
                <ArrowRight className="size-4 text-slate-300" />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
