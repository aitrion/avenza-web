"use client";

import { ChevronRight, Store } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { Avatar } from "@/components/data/avatar";
import { StatusBadge } from "@/components/data/status-badge";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState, LoadingState } from "@/components/states";
import { useMemberships } from "@/features/auth/hooks";

import { ShopStatusBadge } from "./shop-status";

const ROLE_LABEL = { owner: "Owner", employee: "Employee" } as const;

/** /business: the shops the signed-in user belongs to (GET /me/memberships). */
export function ShopPicker() {
  const memberships = useMemberships();

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Store}
        title="Your shops"
        description="Choose the shop you want to work in. Every business screen works on one shop at a time."
      />
      {memberships.data === undefined ? (
        <LoadingState label="Loading your shops…" rows={4} />
      ) : memberships.data.length === 0 ? (
        <EmptyState
          icon={Store}
          title="No shops yet"
          description="Ask your shop owner to invite you."
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {memberships.data.map((membership, index) => (
            <li
              key={membership.shopId}
              className="dash-rise"
              style={{ animationDelay: `${index * 60}ms` }}
            >
              <Link
                href={`/business/${membership.shopId}` as Route}
                className="group flex items-center gap-4 card-surface p-4 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md sm:p-5"
              >
                <Avatar name={membership.shopName} size="lg" brand />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-foreground">{membership.shopName}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <StatusBadge tone="info" icon={null}>
                      {ROLE_LABEL[membership.role]}
                    </StatusBadge>
                    <ShopStatusBadge membership={membership} />
                  </div>
                </div>
                <ChevronRight
                  aria-hidden="true"
                  className="size-5 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-primary"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
