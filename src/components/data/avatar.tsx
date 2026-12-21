import { cn } from "@/lib/utils";

const AVATAR_TONES = [
  "bg-sky-100 text-sky-800",
  "bg-violet-100 text-violet-800",
  "bg-emerald-100 text-emerald-800",
  "bg-amber-100 text-amber-800",
  "bg-rose-100 text-rose-800",
  "bg-indigo-100 text-indigo-800",
] as const;

/** Up to two initials: "Asha Rao" → "AR", "rice" → "R". */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0]?.charAt(0) ?? "";
  const last = parts.length > 1 ? (parts.at(-1)?.charAt(0) ?? "") : "";
  return `${first}${last}`.toUpperCase();
}

function toneFor(name: string): string {
  let hash = 7;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return AVATAR_TONES[hash % AVATAR_TONES.length] ?? AVATAR_TONES[0];
}

interface AvatarProps {
  name: string;
  size?: "sm" | "md" | "lg" | "xl";
  /** Brand gradient tile instead of a pastel circle (identity cards). */
  brand?: boolean;
  /** "square" gives a rounded tile, e.g. the product placeholder (no product images in V1). */
  shape?: "circle" | "square";
  /** Picks the pastel tone (e.g. the category name) so related items share a colour. Defaults to `name`. */
  toneKey?: string;
  className?: string;
}

const SIZES = {
  sm: "size-8 text-[11px]",
  md: "size-10 text-xs",
  lg: "size-11 text-base",
  xl: "size-14 text-xl",
};

/** Initials avatar. Decorative: the name is always shown as text next to it. */
export function Avatar({
  name,
  size = "md",
  brand = false,
  shape = "circle",
  toneKey,
  className,
}: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center font-bold",
        SIZES[size],
        brand
          ? "rounded-xl bg-linear-to-br from-primary to-primary-dark text-white"
          : cn(shape === "square" ? "rounded-xl" : "rounded-full", toneFor(toneKey || name)),
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
