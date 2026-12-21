import { ArrowLeft } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

/** "← All shops" link above a detail page (jai-mata-di BackButton, as a real link). */
export function BackLink({ href, children }: { href: Route; children: string }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg pr-2 text-sm font-semibold text-primary-dark hover:underline"
    >
      <ArrowLeft aria-hidden="true" className="size-4" />
      {children}
    </Link>
  );
}
