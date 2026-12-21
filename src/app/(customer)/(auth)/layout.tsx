import type { ReactNode } from "react";

/** Centred auth pages on the soft brand gradient (jai-mata-di /account). */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative overflow-hidden hero-gradient">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 size-80 rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 size-80 rounded-full bg-brand-secondary/5 blur-3xl" />
      </div>
      <div className="relative max-w-wrap flex min-h-[calc(100dvh-12rem)] items-start justify-center container-px py-10 sm:py-14">
        {children}
      </div>
    </div>
  );
}
