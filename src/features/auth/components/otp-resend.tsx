"use client";

import { RotateCw } from "lucide-react";

import { useToast } from "@/components/feedback/toast";
import { Button } from "@/components/ui/button";

import { getAuthError } from "../errors";
import { useResendOtpMutation } from "../hooks";
import type { OtpPurpose } from "../schemas";

export const OTP_RESEND_COOLDOWN_SECONDS = 60;

interface OtpResendProps {
  purpose: OtpPurpose;
  /** Returns a valid email, or null after showing the field error. */
  getEmail: () => Promise<string | null>;
  /** Seconds left before another code may be requested (from useCooldown). */
  remaining: number;
  startCooldown: (seconds: number) => void;
  onError: (message: string) => void;
  /** "Send code" before any code was sent, "Resend code" after. */
  label?: string;
}

/** "Resend code" with the 60-second cooldown (AUTH_DESIGN.md) and a visible countdown. */
export function OtpResend({
  purpose,
  getEmail,
  remaining,
  startCooldown,
  onError,
  label = "Resend code",
}: OtpResendProps) {
  const { notify } = useToast();
  const resend = useResendOtpMutation();

  async function handleClick() {
    const email = await getEmail();
    if (!email) return;
    try {
      await resend.mutateAsync({ email, purpose });
      startCooldown(OTP_RESEND_COOLDOWN_SECONDS);
      notify(`A new code is on its way to ${email}.`);
    } catch (error) {
      const info = getAuthError(error, "resend");
      if (info.code === "otp_resend_cooldown" || info.code === "rate_limited") {
        startCooldown(info.retryAfterSeconds ?? OTP_RESEND_COOLDOWN_SECONDS);
      }
      onError(info.message);
    }
  }

  return (
    <div className="flex flex-col items-center gap-1 text-sm">
      <Button
        type="button"
        variant="link"
        className="h-auto min-h-10 px-2"
        onClick={() => void handleClick()}
        disabled={remaining > 0 || resend.isPending}
      >
        <RotateCw aria-hidden="true" className={resend.isPending ? "animate-spin" : undefined} />
        {resend.isPending ? "Sending…" : label}
      </Button>
      <p aria-live="polite" className="min-h-5 text-muted-foreground">
        {remaining > 0 ? `You can ask for a new code in ${remaining}s.` : ""}
      </p>
    </div>
  );
}
