"use client";

import { BadgeCheck, CalendarX2, Settings, Store, UserPlus, Users } from "lucide-react";

import { CardTitle, DashCard, DashboardHero, KpiTile, ShortcutTile } from "@/components/dashboard";
import { ComingSoon } from "@/components/layout/coming-soon";
import { Button } from "@/components/ui/button";
import { useMe } from "@/features/auth/hooks";
import { firstName, formatToday, greeting } from "@/lib/format/date";

const SOON = "Arrives in milestone 2";

/** /platform-admin in the jai-mata-di dashboard look. Platform stats arrive in M2. */
export function AdminDashboard() {
  const me = useMe();
  const name = firstName(me.data?.name ?? "");
  return (
    <div className="space-y-4 sm:space-y-6">
      <DashboardHero
        eyebrow={`${greeting()}${name ? `, ${name}` : ""} 👋`}
        title="Platform dashboard"
        subtitle={formatToday()}
        actions={
          <Button variant="white" disabled title="Shop onboarding arrives in milestone 2">
            <UserPlus aria-hidden="true" />
            Onboard a shop (soon)
          </Button>
        }
      />

      <section
        aria-label="Platform summary"
        className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4"
      >
        <KpiTile delay={60} tone="sky" label="Total shops" value="—" icon={Store} sub={SOON} />
        <KpiTile
          delay={110}
          tone="emerald"
          label="Active shops"
          value="—"
          icon={BadgeCheck}
          sub={SOON}
        />
        <KpiTile
          delay={160}
          tone="amber"
          label="Expired shops"
          value="—"
          icon={CalendarX2}
          sub={SOON}
        />
        <KpiTile delay={210} tone="violet" label="Customers" value="—" icon={Users} sub={SOON} />
      </section>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
        <ComingSoon
          className="lg:col-span-2"
          icon={Store}
          title="Shop onboarding"
          description="Add a shop with its owner, GST, address, PIN code and validity dates, then email the owner an invitation."
          plannedFor="Arrives in milestone 2 with the shop directory, status controls and customer search."
        />
        <DashCard delay={300}>
          <CardTitle title="Quick actions" hint="Platform management" />
          <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-2">
            <ShortcutTile title="Shops" meta="Milestone 2" icon={Store} />
            <ShortcutTile title="Onboard" meta="Milestone 2" icon={UserPlus} tone="emerald" />
            <ShortcutTile title="Customers" meta="Milestone 2" icon={Users} tone="violet" />
            <ShortcutTile title="Settings" meta="Milestone 2" icon={Settings} tone="slate" />
          </div>
        </DashCard>
      </div>
    </div>
  );
}
