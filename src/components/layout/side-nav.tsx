"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

import { PlannedLabel } from "./planned-label";
import { isNavItemActive, type NavGroup } from "./types";

interface SideNavProps {
  /** Names the navigation landmark, e.g. "Business". */
  label: string;
  groups: readonly NavGroup[];
  /** Called after a link is chosen (closes the phone sheet). */
  onNavigate?: () => void;
  className?: string;
}

/**
 * Grouped sidebar navigation (jai-mata-di CustomerDashboard SIDEBAR): white
 * rounded card, small uppercase group labels, active item tinted with a left bar.
 * Planned items are visible but not interactive, and say "Soon" in text.
 */
export function SideNav({ label, groups, onNavigate, className }: SideNavProps) {
  const pathname = usePathname();

  return (
    <nav
      aria-label={label}
      className={cn("rounded-2xl bg-card p-2 shadow-sm ring-1 ring-slate-200/80", className)}
    >
      {groups.map((group, index) => (
        <div
          key={group.label ?? `group-${index}`}
          className={cn(index > 0 && "mt-2 border-t border-slate-100 pt-2")}
        >
          {group.label ? (
            <p className="px-3 pt-1.5 pb-1 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              {group.label}
            </p>
          ) : null}
          <ul>
            {group.items.map((item) => {
              const itemClass =
                "relative flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold transition";
              if (item.status === "planned") {
                return (
                  <li key={item.label}>
                    <span
                      aria-disabled="true"
                      className={cn(itemClass, "cursor-not-allowed text-slate-500")}
                    >
                      <item.icon aria-hidden="true" className="size-5 shrink-0" />
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      <PlannedLabel />
                      <span className="sr-only">(coming soon)</span>
                    </span>
                  </li>
                );
              }
              const active = isNavItemActive(item, pathname);
              return (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={onNavigate}
                    className={cn(
                      itemClass,
                      active
                        ? "bg-accent text-primary-dark"
                        : "text-slate-600 hover:bg-slate-50 hover:text-foreground",
                    )}
                  >
                    {active ? (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-2 left-0 w-1 rounded-full bg-primary"
                      />
                    ) : null}
                    <item.icon aria-hidden="true" className="size-5 shrink-0" />
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
