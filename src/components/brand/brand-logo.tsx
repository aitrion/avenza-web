import { cn } from "@/lib/utils";

interface BrandLogoProps {
  /** Area name after the wordmark, e.g. "Business". */
  area?: string;
  /** Hide the wordmark text below `sm` (tile only). */
  compactOnPhone?: boolean;
  className?: string;
}

/**
 * AVENZA logo: gradient tile with the "A" monogram plus the wordmark (the
 * jai-mata-di header layout, AVENZA brand). The tile is decorative; wrap the logo
 * in a link with `aria-label="AVENZA home"` where it links home.
 */
export function BrandLogo({ area, compactOnPhone = false, className }: BrandLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 whitespace-nowrap", className)}>
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary to-brand-secondary text-lg font-extrabold text-white shadow-sm ring-2 ring-primary/15 sm:size-10"
      >
        A
      </span>
      <span className={cn("flex items-baseline gap-2", compactOnPhone && "hidden sm:flex")}>
        <span className="text-lg font-extrabold tracking-[0.16em] text-foreground">AVENZA</span>
        {area ? (
          <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold tracking-normal text-accent-foreground">
            {area}
          </span>
        ) : null}
      </span>
    </span>
  );
}
