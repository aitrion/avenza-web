"use client";

import { useQuery } from "@tanstack/react-query";
import {
  BookOpenCheck,
  CalendarClock,
  IndianRupee,
  Pencil,
  ReceiptText,
  ScanBarcode,
  UserRound,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useState } from "react";

import { CardTitle, DashCard, KpiTile } from "@/components/dashboard";
import { DetailItem, DetailList } from "@/components/data/detail-list";
import { DesktopTable, MobileList } from "@/components/data/mobile-list";
import { Pagination } from "@/components/data/pagination";
import { BackLink } from "@/components/layout/back-link";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState, LoadingState, PermissionDeniedState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { hasPermission, PERMISSIONS } from "@/features/auth/permissions";
import { BillCard, BillsTable } from "@/features/billing/components/bills-list";
import { customersHref, newBillHref } from "@/features/billing/links";
import { CustomerKhata } from "@/features/khata/components/customer-khata";
import { useActiveMembership } from "@/hooks/use-active-membership";
import { formatShortDate } from "@/lib/format/date";
import { formatPaise } from "@/lib/format/money";

import { customerQueries } from "../queries";
import { formatPhone, type ShopCustomer } from "../schemas";
import { AvenzaAccountBadge, KhataBalanceText } from "./customer-bits";
import { CustomerFormDialog } from "./customer-form-dialog";

/**
 * /business/[shopId]/customers/[customerId]: details, stats, khata balance,
 * purchase history (their bills; employees see only their own) and the khata
 * ledger (khata.view). Editing needs customer.manage.
 */
export function CustomerDetail({ shopId, customerId }: { shopId: string; customerId: string }) {
  const { membership, memberships } = useActiveMembership();
  const can = (permission: string) => hasPermission(membership, permission);
  const customer = useQuery({
    ...customerQueries.detail(shopId, customerId),
    enabled: can(PERMISSIONS.customerView),
  });

  if (memberships === undefined) return <LoadingState label="Loading shop…" rows={6} />;
  if (!membership || !can(PERMISSIONS.customerView)) {
    return (
      <PermissionDeniedState
        title="You can't see this shop's customers"
        action={
          <Button asChild variant="outline">
            <Link href={`/business/${shopId}` as Route}>Back to the dashboard</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      <BackLink href={customersHref(shopId)}>All customers</BackLink>
      <QueryState
        query={customer}
        errorTitle="We couldn't load this customer"
        loading={<LoadingState label="Loading customer…" rows={6} />}
      >
        {(data) => (
          <CustomerProfile
            shopId={shopId}
            customer={data}
            canEdit={can(PERMISSIONS.customerManage)}
            canBill={can(PERMISSIONS.billCreate)}
            canViewKhata={can(PERMISSIONS.khataView)}
            canManageKhata={can(PERMISSIONS.khataManage)}
            showCreator={can(PERMISSIONS.billViewAll)}
          />
        )}
      </QueryState>
    </div>
  );
}

interface ProfileProps {
  shopId: string;
  customer: ShopCustomer;
  canEdit: boolean;
  canBill: boolean;
  canViewKhata: boolean;
  canManageKhata: boolean;
  showCreator: boolean;
}

function CustomerProfile({
  shopId,
  customer,
  canEdit,
  canBill,
  canViewKhata,
  canManageKhata,
  showCreator,
}: ProfileProps) {
  const [editing, setEditing] = useState(false);
  return (
    <div className="space-y-5">
      <PageHeader
        icon={UserRound}
        title={customer.name}
        description={customer.phone ? formatPhone(customer.phone) : "No phone number"}
        actions={
          <>
            {canEdit ? (
              <Button type="button" variant="outline" onClick={() => setEditing(true)}>
                <Pencil aria-hidden="true" />
                Edit
              </Button>
            ) : null}
            {canBill ? (
              <Button asChild>
                <Link href={newBillHref(shopId)}>
                  <ScanBarcode aria-hidden="true" />
                  New bill
                </Link>
              </Button>
            ) : null}
          </>
        }
      />
      {customer.hasAvenzaAccount ? (
        <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <AvenzaAccountBadge />
          Their bills and khata also appear in their AVENZA account.
        </p>
      ) : null}

      <section
        aria-label="Customer summary"
        className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4"
      >
        <KpiTile
          tone="sky"
          label="Bills"
          icon={ReceiptText}
          value={customer.stats.billCount.toLocaleString("en-IN")}
        />
        <KpiTile
          tone="indigo"
          label="Total billed"
          icon={IndianRupee}
          value={formatPaise(customer.stats.totalBilledPaise)}
        />
        <KpiTile
          tone="violet"
          label="Last purchase"
          icon={CalendarClock}
          value={
            customer.stats.lastPurchaseAt ? formatShortDate(customer.stats.lastPurchaseAt) : "—"
          }
        />
        <KpiTile
          tone={customer.khataBalancePaise > 0 ? "rose" : "emerald"}
          label="Khata balance"
          icon={BookOpenCheck}
          value={formatPaise(Math.abs(customer.khataBalancePaise))}
          sub={<KhataBalanceText balancePaise={customer.khataBalancePaise} className="text-xs" />}
        />
      </section>

      <DashCard>
        <CardTitle title="Details" />
        <DetailList className="mt-4">
          <DetailItem label="Phone">{formatPhone(customer.phone)}</DetailItem>
          <DetailItem label="Email">{customer.email}</DetailItem>
          <DetailItem label="Address" wide>
            {customer.address}
          </DetailItem>
          <DetailItem label="GSTIN" mono>
            {customer.gstin}
          </DetailItem>
          <DetailItem label="Customer since">{formatShortDate(customer.createdAt)}</DetailItem>
          {customer.notes ? (
            <DetailItem label="Notes" wide>
              {customer.notes}
            </DetailItem>
          ) : null}
        </DetailList>
      </DashCard>

      <Tabs defaultValue="bills">
        <TabsList className="h-11">
          <TabsTrigger value="bills" className="px-4">
            Purchase history
          </TabsTrigger>
          {canViewKhata ? (
            <TabsTrigger value="khata" className="px-4">
              Khata
            </TabsTrigger>
          ) : null}
        </TabsList>
        <TabsContent value="bills" className="mt-3">
          <CustomerBills shopId={shopId} customerId={customer.id} showCreator={showCreator} />
        </TabsContent>
        {canViewKhata ? (
          <TabsContent value="khata" className="mt-3">
            <CustomerKhata shopId={shopId} customerId={customer.id} canManage={canManageKhata} />
          </TabsContent>
        ) : null}
      </Tabs>

      {canEdit ? (
        <CustomerFormDialog
          shopId={shopId}
          mode="edit"
          customer={customer}
          open={editing}
          onOpenChange={setEditing}
        />
      ) : null}
    </div>
  );
}

function CustomerBills({
  shopId,
  customerId,
  showCreator,
}: {
  shopId: string;
  customerId: string;
  showCreator: boolean;
}) {
  const [page, setPage] = useState(1);
  const bills = useQuery(customerQueries.bills(shopId, customerId, { page, pageSize: 10 }));
  return (
    <QueryState
      query={bills}
      errorTitle="We couldn't load their bills"
      loading={<LoadingState label="Loading bills…" rows={4} />}
      isEmpty={(result) => result.data.length === 0}
      empty={
        <EmptyState
          icon={ReceiptText}
          title="No bills yet"
          description={
            showCreator ? "Their bills appear here." : "Bills you create for them appear here."
          }
        />
      }
    >
      {(result) => (
        <div
          className="space-y-4"
          style={{ opacity: bills.isPlaceholderData ? 0.6 : 1 }}
          aria-busy={bills.isPlaceholderData || undefined}
        >
          <MobileList label="Their bills">
            {result.data.map((bill) => (
              <BillCard key={bill.id} shopId={shopId} bill={bill} showCreator={showCreator} />
            ))}
          </MobileList>
          <DesktopTable>
            <BillsTable shopId={shopId} bills={result.data} showCreator={showCreator} />
          </DesktopTable>
          <Pagination
            label="Bill pages"
            page={result.meta.page}
            totalPages={result.meta.totalPages}
            onPageChange={setPage}
          />
        </div>
      )}
    </QueryState>
  );
}
