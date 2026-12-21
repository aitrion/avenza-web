import { LogIn, Store, UserPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PublicPageHero } from "@/components/site/public-page-hero";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Contact",
  description: "Bring your shop to AVENZA or get help with your account.",
};

export default function ContactPage() {
  return (
    <>
      <PublicPageHero
        eyebrow="Contact"
        title="Talk to the AVENZA team"
        description="Shops join AVENZA by invitation. Tell the AVENZA team about your shop and they will set it up and email the owner an invitation to set a password."
      />
      <section
        aria-label="How we can help"
        className="max-w-wrap mt-10 grid gap-5 container-px md:grid-cols-3"
      >
        <div className="flex flex-col gap-3 card-surface p-6">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
            <Store aria-hidden="true" className="size-6" />
          </span>
          <h2 className="text-lg">Bring your shop online</h2>
          <p className="text-muted-foreground">
            Contact details for shop onboarding will be published here before the pilot launch.
            Already invited? Open the link in your invitation email.
          </p>
        </div>
        <div className="flex flex-col gap-3 card-surface p-6">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
            <LogIn aria-hidden="true" className="size-6" />
          </span>
          <h2 className="text-lg">Shop owners and employees</h2>
          <p className="text-muted-foreground">
            Sign in with the email or phone number your invitation was sent to.
          </p>
          <Button asChild variant="outline" className="mt-auto w-fit">
            <Link href="/login">Business sign in</Link>
          </Button>
        </div>
        <div className="flex flex-col gap-3 card-surface p-6">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <UserPlus aria-hidden="true" className="size-6" />
          </span>
          <h2 className="text-lg">Shoppers</h2>
          <p className="text-muted-foreground">
            Create a free account to keep your bills and khata from every shop in one place.
          </p>
          <Button asChild className="mt-auto w-fit">
            <Link href="/register">Create account</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
