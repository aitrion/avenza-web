"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";

import { useToast } from "@/components/feedback/toast";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CopyButtonProps {
  value: string;
  /** What is copied, e.g. "UPI ID": the button reads "Copy UPI ID". */
  label: string;
  className?: string;
}

/** Copies a value (UPI ID, account number, IFSC) and confirms with a toast. */
export function CopyButton({ value, label, className }: CopyButtonProps) {
  const { notify } = useToast();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      notify(`${label} copied.`);
    } catch {
      notify(`We couldn't copy the ${label}. Select it and copy it by hand.`, { tone: "error" });
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => void copy()}
      aria-label={`Copy ${label}`}
      className={cn("h-10 shrink-0", className)}
    >
      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      {copied ? "Copied" : "Copy"}
    </Button>
  );
}
