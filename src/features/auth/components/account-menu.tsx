"use client";

import { Avatar } from "@/components/data/avatar";

import { useMe } from "../hooks";
import { SignOutButton } from "./sign-out-button";

/** Top-bar identity for dashboards: avatar, name and email (from `sm`), and sign out. */
export function AccountMenu() {
  const me = useMe();
  const name = me.data?.name ?? "";
  return (
    <div className="flex items-center gap-3">
      {me.data ? (
        <div className="hidden items-center gap-2.5 md:flex">
          <Avatar name={name || me.data.email} size="sm" />
          <div className="min-w-0 leading-tight">
            <p className="max-w-40 truncate text-sm font-semibold text-foreground">{name}</p>
            <p className="max-w-40 truncate text-xs text-muted-foreground">{me.data.email}</p>
          </div>
        </div>
      ) : null}
      <SignOutButton size="sm" compact />
    </div>
  );
}
