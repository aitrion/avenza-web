"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Users } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { Avatar } from "@/components/data/avatar";
import {
  CardDetail,
  cardActionClass,
  DesktopTable,
  MobileCard,
  MobileList,
} from "@/components/data/mobile-list";
import { ListMetaBar, Pagination } from "@/components/data/pagination";
import { SearchBar } from "@/components/data/search-bar";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState, LoadingState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { useListParams } from "@/hooks/use-list-params";
import { formatShortDate } from "@/lib/format/date";

import { adminQueries } from "../queries";
import type { CustomerSummary } from "../schemas";
import { CustomerStatusBadge } from "./customer-status-badge";

/** /platform-admin/customers: registered customers, searchable by name, email or phone. */
export function CustomersList() {
  const { params, setParams } = useListParams({ q: "" });
  const customers = useQuery(adminQueries.customerList(params));

  return (
    <div className="space-y-5">
      <PageHeader
        icon={Users}
        title="Customers"
        description="People who registered on AVENZA to shop. Shop staff and admins are not listed."
      />
      <SearchBar
        key={params.q}
        label="Search customers"
        placeholder="Name, email or phone number"
        defaultValue={params.q}
        onSearch={(q) => setParams({ q })}
      />
      <QueryState
        query={customers}
        errorTitle="We couldn't load customers"
        loading={<LoadingState label="Loading customers…" rows={6} />}
        isEmpty={(page) => page.data.length === 0}
        empty={
          <EmptyState
            icon={Users}
            title={params.q ? "No customers match" : "No customers yet"}
            description={
              params.q
                ? "Check the spelling, or search by email or phone instead."
                : "Customers appear here once they register."
            }
            action={
              params.q ? (
                <Button variant="outline" onClick={() => setParams({ q: "" })}>
                  Clear search
                </Button>
              ) : undefined
            }
          />
        }
      >
        {(page) => (
          <div
            className="space-y-4 transition-opacity"
            style={{ opacity: customers.isPlaceholderData ? 0.6 : 1 }}
            aria-busy={customers.isPlaceholderData || undefined}
          >
            <ListMetaBar
              meta={page.meta}
              itemLabel="customers"
              onPageSizeChange={(pageSize) => setParams({ pageSize })}
            />
            <MobileList label="Customers">
              {page.data.map((customer) => (
                <MobileCard
                  key={customer.id}
                  title={customer.name}
                  subtitle={customer.email}
                  badge={<CustomerStatusBadge status={customer.status} />}
                  actions={
                    <Link href={customerHref(customer)} className={cardActionClass}>
                      View details
                      <span className="sr-only">for {customer.name}</span>
                    </Link>
                  }
                >
                  <CardDetail label="Phone">{customer.phone ?? "Not added"}</CardDetail>
                  <CardDetail label="Joined">{formatShortDate(customer.createdAt)}</CardDetail>
                </MobileCard>
              ))}
            </MobileList>
            <DesktopTable>
              <table>
                <caption className="sr-only">Customers</caption>
                <thead>
                  <tr>
                    <th scope="col">Customer</th>
                    <th scope="col">Phone</th>
                    <th scope="col">Joined</th>
                    <th scope="col">Last sign-in</th>
                    <th scope="col">Status</th>
                    <th scope="col">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {page.data.map((customer) => (
                    <tr key={customer.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <Avatar name={customer.name} size="sm" />
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground">{customer.name}</p>
                            <p className="text-xs break-all text-muted-foreground">
                              {customer.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td>{customer.phone ?? <span className="text-muted-foreground">—</span>}</td>
                      <td className="whitespace-nowrap">{formatShortDate(customer.createdAt)}</td>
                      <td className="whitespace-nowrap">
                        {customer.lastLoginAt ? (
                          formatShortDate(customer.lastLoginAt)
                        ) : (
                          <span className="text-muted-foreground">Never</span>
                        )}
                      </td>
                      <td>
                        <CustomerStatusBadge status={customer.status} />
                      </td>
                      <td className="text-right">
                        <Link
                          href={customerHref(customer)}
                          className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-primary-dark hover:bg-accent"
                        >
                          View
                          <ChevronRight aria-hidden="true" className="size-4" />
                          <span className="sr-only">{customer.name}</span>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </DesktopTable>
            <Pagination
              label="Customers pages"
              page={page.meta.page}
              totalPages={page.meta.totalPages}
              onPageChange={(next) => setParams({ page: next })}
            />
          </div>
        )}
      </QueryState>
    </div>
  );
}

function customerHref(customer: CustomerSummary): Route {
  return `/platform-admin/customers/${customer.id}` as Route;
}
