"use client";

import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, MailWarning } from "lucide-react";

import { CardTitle, DashCard } from "@/components/dashboard";
import { Avatar } from "@/components/data/avatar";
import { DetailItem, DetailList } from "@/components/data/detail-list";
import { StatusBadge } from "@/components/data/status-badge";
import { ComingSoon } from "@/components/layout/coming-soon";
import { BackLink } from "@/components/layout/back-link";
import { LoadingState, QueryState } from "@/components/states";
import { formatDateTime } from "@/lib/format/date";

import { adminQueries } from "../queries";
import { CustomerStatusBadge } from "./customer-status-badge";

/** /platform-admin/customers/[userId]: a customer's account information (read-only). */
export function CustomerDetail({ userId }: { userId: string }) {
  const customer = useQuery(adminQueries.customer(userId));
  return (
    <div className="space-y-5">
      <BackLink href="/platform-admin/customers">All customers</BackLink>
      <QueryState
        query={customer}
        errorTitle="We couldn't load this customer"
        loading={<LoadingState label="Loading customer…" rows={6} />}
      >
        {(data) => (
          <>
            <div className="flex items-center gap-4 card-surface p-4 sm:p-6">
              <Avatar name={data.name} size="lg" />
              <div className="min-w-0">
                <h1 className="text-[clamp(1.375rem,1vw+1.1rem,1.75rem)] leading-tight break-words">
                  {data.name}
                </h1>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <CustomerStatusBadge status={data.status} />
                  {data.emailVerified ? (
                    <StatusBadge tone="success" icon={BadgeCheck}>
                      Email verified
                    </StatusBadge>
                  ) : (
                    <StatusBadge tone="warning" icon={MailWarning}>
                      Email not verified
                    </StatusBadge>
                  )}
                </div>
              </div>
            </div>
            <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
              <DashCard className="lg:col-span-2" aria-labelledby="customer-account-title">
                <CardTitle id="customer-account-title" title="Account" />
                <DetailList className="mt-4">
                  <DetailItem label="Name">{data.name}</DetailItem>
                  <DetailItem label="Email">
                    <a
                      href={`mailto:${data.email}`}
                      className="break-all text-primary-dark hover:underline"
                    >
                      {data.email}
                    </a>
                  </DetailItem>
                  <DetailItem label="Phone">
                    {data.phone ? (
                      <a href={`tel:${data.phone}`} className="text-primary-dark hover:underline">
                        {data.phone}
                      </a>
                    ) : null}
                  </DetailItem>
                  <DetailItem label="Registered">{formatDateTime(data.createdAt)}</DetailItem>
                  <DetailItem label="Last sign-in">
                    {data.lastLoginAt ? formatDateTime(data.lastLoginAt) : "Never"}
                  </DetailItem>
                </DetailList>
              </DashCard>
              <ComingSoon
                title="Orders and bills"
                description="This customer's orders and bills across shops."
                plannedFor="Arrives with the marketplace and customer bills (milestone 6)."
              />
            </div>
          </>
        )}
      </QueryState>
    </div>
  );
}
