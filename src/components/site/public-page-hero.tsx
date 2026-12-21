import type { ReactNode } from "react";

interface PublicPageHeroProps {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
}

/** Title band for public pages (About, Contact, Shops): soft gradient, underlined heading. */
export function PublicPageHero({ eyebrow, title, description, children }: PublicPageHeroProps) {
  return (
    <section className="relative overflow-hidden hero-gradient">
      <div className="relative max-w-wrap container-px py-12 sm:py-16 md:py-20">
        <div className="max-w-3xl">
          {eyebrow ? (
            <p className="text-sm font-semibold tracking-wider text-primary-dark uppercase">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="heading-underline mt-2 text-h1">{title}</h1>
          {description ? (
            <p className="mt-8 text-lg leading-relaxed text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {children ? <div className="mt-8">{children}</div> : null}
      </div>
    </section>
  );
}
