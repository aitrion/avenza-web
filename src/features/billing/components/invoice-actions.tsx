"use client";

import { Download, Loader2, MessageCircle, Printer } from "lucide-react";
import { useState } from "react";

import { useToast } from "@/components/feedback/toast";
import { Button } from "@/components/ui/button";

import type { Bill } from "../schemas";
import { billWhatsAppLink } from "../share";
import type { InvoicePaymentDetails } from "./bill-invoice";

interface InvoiceActionsProps {
  bill: Bill;
  paymentDetails: InvoicePaymentDetails | null;
  /** Larger buttons (after saving a bill at the till). */
  size?: "default" | "lg";
  /** WhatsApp to the bill's customer: for the shop, not for the customer's own copy. */
  showWhatsApp?: boolean;
}

/**
 * Print (the browser's dialog with the A4 print stylesheet), Download PDF
 * (built in the browser; jsPDF and html-to-image load on the first click) and
 * WhatsApp (a wa.me link with a short summary to the customer's number).
 */
export function InvoiceActions({
  bill,
  paymentDetails,
  size = "default",
  showWhatsApp = true,
}: InvoiceActionsProps) {
  const { notify } = useToast();
  const [downloading, setDownloading] = useState(false);

  async function download() {
    setDownloading(true);
    try {
      const { createInvoicePdf, downloadFile } = await import("../invoice-pdf");
      downloadFile(await createInvoicePdf(bill, paymentDetails));
    } catch {
      notify("We couldn't create the PDF. Please try again.", { tone: "error" });
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2 print:hidden">
      <Button type="button" size={size} onClick={() => window.print()}>
        <Printer aria-hidden="true" />
        Print
      </Button>
      <Button
        type="button"
        size={size}
        variant="outline"
        onClick={() => void download()}
        disabled={downloading}
        aria-busy={downloading || undefined}
      >
        {downloading ? (
          <Loader2 aria-hidden="true" className="animate-spin" />
        ) : (
          <Download aria-hidden="true" />
        )}
        {downloading ? "Preparing PDF…" : "Download PDF"}
      </Button>
      {showWhatsApp ? (
        <Button asChild size={size} variant="outline">
          <a href={billWhatsAppLink(bill)} target="_blank" rel="noopener noreferrer">
            <MessageCircle aria-hidden="true" />
            WhatsApp
            <span className="sr-only">
              {bill.customer.phone
                ? ` (opens a chat with ${bill.customer.phone})`
                : " (opens WhatsApp)"}
            </span>
          </a>
        </Button>
      ) : null}
    </div>
  );
}
