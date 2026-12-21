/**
 * Accent tones for KPI tiles, shortcut tiles, avatars and badges (the jai-mata-di
 * TONE palette). Text classes use the -700 shade so text on the -50/-100 tint
 * passes WCAG AA. A tone is decoration: never the only signal of a status.
 */
export type Tone = "sky" | "violet" | "emerald" | "amber" | "indigo" | "orange" | "rose" | "slate";

export const TONE_CLASSES: Record<Tone, { chip: string; blob: string; tint: string }> = {
  sky: { chip: "bg-sky-100 text-sky-700", blob: "bg-sky-50", tint: "bg-sky-50 text-sky-700" },
  violet: {
    chip: "bg-violet-100 text-violet-700",
    blob: "bg-violet-50",
    tint: "bg-violet-50 text-violet-700",
  },
  emerald: {
    chip: "bg-emerald-100 text-emerald-700",
    blob: "bg-emerald-50",
    tint: "bg-emerald-50 text-emerald-700",
  },
  amber: {
    chip: "bg-amber-100 text-amber-800",
    blob: "bg-amber-50",
    tint: "bg-amber-50 text-amber-800",
  },
  indigo: {
    chip: "bg-indigo-100 text-indigo-700",
    blob: "bg-indigo-50",
    tint: "bg-indigo-50 text-indigo-700",
  },
  orange: {
    chip: "bg-orange-100 text-orange-800",
    blob: "bg-orange-50",
    tint: "bg-orange-50 text-orange-800",
  },
  rose: { chip: "bg-rose-100 text-rose-700", blob: "bg-rose-50", tint: "bg-rose-50 text-rose-700" },
  slate: {
    chip: "bg-slate-100 text-slate-700",
    blob: "bg-slate-50",
    tint: "bg-slate-100 text-slate-700",
  },
};

/** Inline style that staggers a `dash-rise` entrance. */
export function riseDelay(ms = 0): { animationDelay: string } {
  return { animationDelay: `${ms}ms` };
}
