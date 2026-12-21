"use client";

import { useQuery } from "@tanstack/react-query";
import {
  CalendarPlus,
  Mail,
  MailCheck,
  MapPin,
  Pencil,
  Phone,
  PlayCircle,
  PauseCircle,
  Send,
  Store,
  UserRound,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useState } from "react";

import { CardTitle, DashCard } from "@/components/dashboard";
import { DetailItem, DetailList } from "@/components/data/detail-list";
import { StatusBadge } from "@/components/data/status-badge";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { useToast } from "@/components/feedback/toast";
import { FormAlert } from "@/components/forms/form-alert";
import { BackLink } from "@/components/layout/back-link";
import { LoadingState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { InvitationStatusBadge } from "@/features/shops/components/invitation-status-badge";
import { ShopLifecycleBadge } from "@/features/shops/components/shop-lifecycle-badge";
import type { Shop } from "@/features/shops/schemas";
import { getShopLifecycle } from "@/features/shops/status";
import { describeApiError } from "@/lib/api";
import { formatBps } from "@/lib/constants/gst";
import { addDaysToIsoDate, formatDateTime, formatIsoDate, todayIsoDate } from "@/lib/format/date";

import {
  useActivateShopMutation,
  useResendShopInviteMutation,
  useUpdateShopMutation,
} from "../hooks";
import { adminQueries } from "../queries";
import { SuspendShopDialog } from "./suspend-shop-dialog";

/** /platform-admin/shops/[shopId]: everything about one shop, with its status controls. */
export function ShopDetail({ shopId }: { shopId: string }) {
  const shop = useQuery(adminQueries.shop(shopId));
  return (
    <div className="space-y-5">
      <BackLink href="/platform-admin/shops">All shops</BackLink>
      <QueryState
        query={shop}
        errorTitle="We couldn't load this shop"
        loading={<LoadingState label="Loading shop…" rows={8} />}
      >
        {(data) => <ShopDetailBody shop={data} />}
      </QueryState>
    </div>
  );
}

/**
 * New end date for a "+N days" shortcut: added to the current end date, or to
 * today when the validity has already ended (so the shop gets the full N days).
 */
export function extendedValidTo(validTo: string, days: number, today: string): string {
  return addDaysToIsoDate(validTo >= today ? validTo : today, days);
}

function ShopDetailBody({ shop }: { shop: Shop }) {
  const today = todayIsoDate();
  const lifecycle = getShopLifecycle(shop, today);
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [activateOpen, setActivateOpen] = useState(false);
  const suspended = shop.status === "suspended";
  const { address } = shop;

  return (
    <>
      <div className="flex flex-col gap-4 card-surface p-4 sm:flex-row sm:items-start sm:justify-between sm:p-6">
        <div className="flex min-w-0 items-center gap-4">
          <span
            aria-hidden="true"
            className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-primary to-primary-dark text-xl font-bold text-white shadow-brand"
          >
            {shop.name.trim().charAt(0).toUpperCase() || "?"}
          </span>
          <div className="min-w-0">
            <h1 className="text-[clamp(1.375rem,1vw+1.1rem,1.875rem)] leading-tight break-words">
              {shop.name}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <ShopLifecycleBadge lifecycle={lifecycle} />
              {shop.businessType ? <span>{shop.businessType}</span> : null}
              <span>
                {address.city}, {address.pinCode}
              </span>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 sm:justify-end">
          <Button asChild variant="outline">
            <Link href={`/platform-admin/shops/${shop.id}/edit` as Route}>
              <Pencil aria-hidden="true" />
              Edit
            </Link>
          </Button>
          {suspended ? (
            <Button onClick={() => setActivateOpen(true)}>
              <PlayCircle aria-hidden="true" />
              Activate
            </Button>
          ) : (
            <Button variant="destructive" onClick={() => setSuspendOpen(true)}>
              <PauseCircle aria-hidden="true" />
              Suspend
            </Button>
          )}
        </div>
      </div>

      {suspended ? (
        <FormAlert title="This shop is suspended">
          {shop.suspendedReason ? `Reason: ${shop.suspendedReason}` : "No reason was recorded."}
        </FormAlert>
      ) : null}
      {!suspended && shop.isExpired ? (
        <FormAlert title="Validity has ended">
          Staff can&apos;t work in this shop until its validity is extended.
        </FormAlert>
      ) : null}

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
        <div className="space-y-4 sm:space-y-6 lg:col-span-2">
          <DashCard aria-labelledby="shop-details-title">
            <CardTitle id="shop-details-title" title="Shop details" />
            <DetailList className="mt-4">
              <DetailItem label="Shop name">{shop.name}</DetailItem>
              <DetailItem label="Business type">{shop.businessType}</DetailItem>
              <DetailItem label="GSTIN" mono>
                {shop.gstin}
              </DetailItem>
              <DetailItem label="Shop phone">
                {shop.contact.phone ? (
                  <a
                    href={`tel:${shop.contact.phone}`}
                    className="text-primary-dark hover:underline"
                  >
                    {shop.contact.phone}
                  </a>
                ) : null}
              </DetailItem>
              <DetailItem label="Shop email">
                {shop.contact.email ? (
                  <a
                    href={`mailto:${shop.contact.email}`}
                    className="break-all text-primary-dark hover:underline"
                  >
                    {shop.contact.email}
                  </a>
                ) : null}
              </DetailItem>
              <DetailItem label="Web address">{shop.slug}</DetailItem>
            </DetailList>
          </DashCard>

          <DashCard aria-labelledby="shop-address-title">
            <CardTitle id="shop-address-title" title="Address" />
            <DetailList className="mt-4">
              <DetailItem label="Address" wide>
                {[address.line1, address.line2].filter(Boolean).join(", ")}
              </DetailItem>
              <DetailItem label="City or town">{address.city}</DetailItem>
              <DetailItem label="District">{address.district}</DetailItem>
              <DetailItem label="State">{address.state}</DetailItem>
              <DetailItem label="PIN code">{address.pinCode}</DetailItem>
              <DetailItem label="Map location" wide>
                {shop.location ? (
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${shop.location.lat}&mlon=${shop.location.lng}#map=17/${shop.location.lat}/${shop.location.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-primary-dark hover:underline"
                  >
                    <MapPin aria-hidden="true" className="size-4" />
                    {shop.location.lat}, {shop.location.lng}
                    <span className="sr-only">(opens a map in a new tab)</span>
                  </a>
                ) : null}
              </DetailItem>
            </DetailList>
          </DashCard>

          <DashCard aria-labelledby="shop-settings-title">
            <CardTitle
              id="shop-settings-title"
              title="Shop settings"
              hint="Managed by the owner in their business area"
            />
            <DetailList className="mt-4" columns={3}>
              <DetailItem label="GST registered">
                {shop.settings.tax.gstRegistered ? "Yes" : "No"}
              </DetailItem>
              <DetailItem label="Default GST rate">
                {formatBps(shop.settings.tax.defaultTaxRateBps)}
              </DetailItem>
              <DetailItem label="Prices include tax">
                {shop.settings.tax.pricesIncludeTax ? "Yes" : "No"}
              </DetailItem>
              <DetailItem label="Invoice prefix" mono>
                {shop.settings.invoice.prefix}
              </DetailItem>
              <DetailItem label="Visible on marketplace">
                {shop.marketplace.visible ? "Yes" : "No"}
              </DetailItem>
              <DetailItem label="Takes online orders">
                {shop.marketplace.acceptsOrders ? "Yes" : "No"}
              </DetailItem>
            </DetailList>
          </DashCard>
        </div>

        <div className="space-y-4 sm:space-y-6">
          <OwnerCard shop={shop} />
          <ValidityCard shop={shop} today={today} />
          <DashCard aria-labelledby="shop-record-title">
            <CardTitle id="shop-record-title" title="Record" />
            <DetailList className="mt-4" columns={1}>
              <DetailItem label="Onboarded">{formatDateTime(shop.createdAt)}</DetailItem>
              <DetailItem label="Last updated">{formatDateTime(shop.updatedAt)}</DetailItem>
            </DetailList>
          </DashCard>
        </div>
      </div>

      <SuspendShopDialog
        shopId={shop.id}
        shopName={shop.name}
        open={suspendOpen}
        onOpenChange={setSuspendOpen}
      />
      <ActivateShopDialog shop={shop} open={activateOpen} onOpenChange={setActivateOpen} />
    </>
  );
}

function OwnerCard({ shop }: { shop: Shop }) {
  const { notify } = useToast();
  const resend = useResendShopInviteMutation(shop.id);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { owner } = shop;
  const canResend = owner.invitationStatus !== "accepted";

  async function onResend() {
    setError(null);
    try {
      await resend.mutateAsync();
      notify(`A new invitation is on its way to ${owner.email}.`);
      setConfirmOpen(false);
    } catch (caught) {
      setError(
        describeApiError(caught, {
          conflict: "The owner has already accepted the invitation. Refresh to see the latest.",
        }).message,
      );
    }
  }

  return (
    <DashCard aria-labelledby="shop-owner-title">
      <CardTitle id="shop-owner-title" title="Owner" />
      <div className="mt-4 flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-700">
          <UserRound aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="font-semibold text-foreground">{owner.name || shop.ownerName}</p>
          <a
            href={`mailto:${owner.email}`}
            className="mt-0.5 flex items-center gap-1.5 text-sm break-all text-primary-dark hover:underline"
          >
            <Mail aria-hidden="true" className="size-4 shrink-0" />
            {owner.email}
          </a>
          {owner.phone ? (
            <a
              href={`tel:${owner.phone}`}
              className="mt-0.5 flex items-center gap-1.5 text-sm text-primary-dark hover:underline"
            >
              <Phone aria-hidden="true" className="size-4 shrink-0" />
              {owner.phone}
            </a>
          ) : null}
          <div className="mt-2">
            <InvitationStatusBadge status={owner.invitationStatus} />
          </div>
        </div>
      </div>
      {canResend ? (
        <Button variant="outline" className="mt-4 w-full" onClick={() => setConfirmOpen(true)}>
          <Send aria-hidden="true" />
          Resend invite
        </Button>
      ) : (
        <p className="mt-4 flex items-center gap-1.5 text-sm text-muted-foreground">
          <MailCheck aria-hidden="true" className="size-4 text-success-strong" />
          The owner has set up their account.
        </p>
      )}
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          setConfirmOpen(open);
          if (!open) setError(null);
        }}
        title="Resend the invitation?"
        description={`We'll email a new link to ${owner.email}. Earlier links stop working.`}
        confirmLabel="Resend invite"
        pendingLabel="Sending…"
        pending={resend.isPending}
        error={error}
        onConfirm={() => void onResend()}
      />
    </DashCard>
  );
}

const EXTEND_OPTIONS = [
  { days: 30, label: "+30 days" },
  { days: 90, label: "+90 days" },
  { days: 365, label: "+1 year" },
] as const;

function ValidityCard({ shop, today }: { shop: Shop; today: string }) {
  const { notify } = useToast();
  const update = useUpdateShopMutation(shop.id);
  const [days, setDays] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const newValidTo = days === null ? null : extendedValidTo(shop.validTo, days, today);

  async function onExtend() {
    if (!newValidTo) return;
    setError(null);
    try {
      await update.mutateAsync({ validTo: newValidTo });
      notify(`Validity extended to ${formatIsoDate(newValidTo)}.`);
      setDays(null);
    } catch (caught) {
      setError(describeApiError(caught).message);
    }
  }

  return (
    <DashCard aria-labelledby="shop-validity-title">
      <CardTitle id="shop-validity-title" title="Validity" />
      <DetailList className="mt-4">
        <DetailItem label="From">{formatIsoDate(shop.validFrom)}</DetailItem>
        <DetailItem label="To">{formatIsoDate(shop.validTo)}</DetailItem>
      </DetailList>
      <div className="mt-3">
        {shop.isAccessible ? (
          <StatusBadge tone="success" icon={Store}>
            Staff can work in this shop
          </StatusBadge>
        ) : (
          <StatusBadge tone="warning" icon={Store}>
            Staff can&apos;t work in this shop now
          </StatusBadge>
        )}
      </div>
      <p className="mt-4 mb-2 flex items-center gap-1.5 text-sm font-semibold text-foreground">
        <CalendarPlus aria-hidden="true" className="size-4" />
        Extend validity
      </p>
      <div className="grid grid-cols-3 gap-2">
        {EXTEND_OPTIONS.map((option) => (
          <Button
            key={option.days}
            variant="outline"
            size="sm"
            onClick={() => setDays(option.days)}
          >
            {option.label}
          </Button>
        ))}
      </div>
      <ConfirmDialog
        open={days !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDays(null);
            setError(null);
          }
        }}
        title="Extend validity?"
        description={
          newValidTo
            ? `${shop.name} will be valid until ${formatIsoDate(newValidTo)} (currently ${formatIsoDate(shop.validTo)}).`
            : ""
        }
        confirmLabel="Extend"
        pendingLabel="Extending…"
        pending={update.isPending}
        error={error}
        onConfirm={() => void onExtend()}
      />
    </DashCard>
  );
}

function ActivateShopDialog({
  shop,
  open,
  onOpenChange,
}: {
  shop: Shop;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { notify } = useToast();
  const activate = useActivateShopMutation(shop.id);
  const [error, setError] = useState<string | null>(null);

  async function onActivate() {
    setError(null);
    try {
      const saved = await activate.mutateAsync();
      notify(
        saved.isAccessible
          ? `${saved.name} is active again.`
          : `${saved.name} is active, but its validity has ended. Extend it so staff can work.`,
      );
      onOpenChange(false);
    } catch (caught) {
      setError(
        describeApiError(caught, {
          invalid_state_transition: "This shop is already active. Refresh to see its status.",
        }).message,
      );
    }
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setError(null);
      }}
      title={`Activate ${shop.name}?`}
      description="The owner and employees get their access back, and the shop can appear on the marketplace again."
      confirmLabel="Activate shop"
      pendingLabel="Activating…"
      pending={activate.isPending}
      error={error}
      onConfirm={() => void onActivate()}
    />
  );
}
