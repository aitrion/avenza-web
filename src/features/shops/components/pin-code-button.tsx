"use client";

import { MapPin } from "lucide-react";
import { useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

import { usePinCode } from "../use-pin-code";
import { PinCodeForm } from "./pin-code-form";

/** Header chip showing the saved PIN code; opens a dialog to set or change it. */
export function PinCodeButton({ className }: { className?: string }) {
  const { pinCode } = usePinCode();
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={pinCode ? `PIN code ${pinCode}. Change PIN code` : "Set your PIN code"}
        className={cn(
          "inline-flex h-11 items-center gap-1.5 rounded-xl border border-border bg-white px-3 text-sm font-semibold text-primary-dark shadow-sm transition hover:bg-surface-2 active:scale-95",
          className,
        )}
      >
        <MapPin aria-hidden="true" className="size-4" />
        <span className="font-mono tracking-wide">{pinCode ?? "PIN"}</span>
      </button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Your PIN code</DialogTitle>
          <DialogDescription>We show shops and prices around this PIN code.</DialogDescription>
        </DialogHeader>
        <PinCodeForm size="compact" onSaved={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
