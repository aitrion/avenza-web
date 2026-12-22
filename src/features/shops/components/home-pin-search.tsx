"use client";

import { useRouter } from "next/navigation";

import { PinCodeForm } from "./pin-code-form";

/** The home-page PIN code search: saves the PIN code and opens the shops around it. */
export function HomePinSearch() {
  const router = useRouter();
  return <PinCodeForm submitLabel="Find shops" onSaved={() => router.push("/shops")} />;
}
