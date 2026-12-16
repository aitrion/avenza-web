"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar";

import { BrandWordmark } from "./brand-wordmark";
import { PlannedLabel } from "./planned-label";
import { isNavItemActive, type NavItem } from "./types";

interface SidebarShellProps {
  /** Area name, e.g. "Business" or "Platform admin". Also labels the navigation landmark. */
  areaLabel: string;
  navItems: readonly NavItem[];
  /** Content on the right of the top bar, e.g. the active-shop indicator. */
  headerSlot?: ReactNode;
  children: ReactNode;
}

/**
 * Shell for the business and platform-admin areas: a navy sidebar that is full
 * width on desktop, collapses to an icon rail, and becomes a slide-in sheet on
 * phones; plus a sticky top bar and the main landmark.
 */
export function SidebarShell({ areaLabel, navItems, headerSlot, children }: SidebarShellProps) {
  const pathname = usePathname();

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader className="h-14 justify-center px-3">
          <BrandWordmark
            area={areaLabel}
            inverse
            className="group-data-[collapsible=icon]:hidden"
          />
          <span
            aria-hidden="true"
            className="hidden text-center font-bold text-sidebar-foreground group-data-[collapsible=icon]:block"
          >
            A
          </span>
        </SidebarHeader>
        <SidebarContent>
          <nav aria-label={areaLabel}>
            <SidebarGroup>
              <SidebarGroupLabel>Navigation</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {navItems.map((item) => (
                    <SidebarMenuItem key={item.label}>
                      {item.status === "available" ? (
                        <SidebarMenuButton
                          asChild
                          isActive={isNavItemActive(item, pathname)}
                          tooltip={item.label}
                          className="min-h-10"
                        >
                          <Link
                            href={item.href}
                            aria-current={isNavItemActive(item, pathname) ? "page" : undefined}
                          >
                            <item.icon aria-hidden="true" />
                            <span>{item.label}</span>
                          </Link>
                        </SidebarMenuButton>
                      ) : (
                        <>
                          <SidebarMenuButton
                            aria-disabled="true"
                            tooltip={`${item.label} (planned)`}
                            className="min-h-10 cursor-not-allowed opacity-70 hover:bg-transparent hover:text-sidebar-foreground active:bg-transparent"
                          >
                            <item.icon aria-hidden="true" />
                            <span>{item.label}</span>
                            <span className="sr-only">(planned, not available yet)</span>
                          </SidebarMenuButton>
                          <SidebarMenuBadge aria-hidden="true">
                            <PlannedLabel />
                          </SidebarMenuBadge>
                        </>
                      )}
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </nav>
        </SidebarContent>
        <SidebarRail />
      </Sidebar>
      <SidebarInset>
        <header className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b bg-card px-3 md:px-4">
          <SidebarTrigger className="size-10" aria-label="Toggle navigation" />
          <Separator orientation="vertical" className="mx-1 data-[orientation=vertical]:h-6" />
          <div className="flex min-w-0 flex-1 items-center justify-between gap-2">{headerSlot}</div>
        </header>
        <main id="main-content" tabIndex={-1} className="flex-1 p-4 outline-none md:p-6">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
