"use client";

import { BillInvoice, type InvoicePaymentDetails } from "./components/bill-invoice";
import { invoiceFileName, type Bill } from "./schemas";

/** A4 width at 96 dpi: the invoice is laid out at this width before capture. */
const A4_WIDTH_PX = 794;
const PAGE_W_MM = 210;
const PAGE_H_MM = 297;
const MARGIN_MM = 10;

const isSafari = () =>
  typeof navigator !== "undefined" &&
  /^((?!chrome|chromium|android|crios|fxios).)*safari/i.test(navigator.userAgent);

/**
 * Builds an A4 PDF of the invoice in the browser (D16, jai-mata-di
 * `createInvoicePdf`): the invoice is rendered off-screen at A4 width, captured
 * with html-to-image and placed on A4 pages with jsPDF; long bills continue on
 * extra pages, breaking between table rows. Both libraries are loaded only
 * when this runs, so they never weigh on the POS or the bill page.
 */
export async function createInvoicePdf(
  bill: Bill,
  paymentDetails: InvoicePaymentDetails | null,
): Promise<File> {
  const [{ createRoot }, { flushSync }, { toCanvas }, { jsPDF }] = await Promise.all([
    import("react-dom/client"),
    import("react-dom"),
    import("html-to-image"),
    import("jspdf"),
  ]);

  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  Object.assign(host.style, {
    position: "fixed",
    left: "-10000px",
    top: "0",
    width: `${A4_WIDTH_PX}px`,
    background: "#ffffff",
    pointerEvents: "none",
  });
  document.body.appendChild(host);
  const root = createRoot(host);

  try {
    flushSync(() =>
      root.render(<BillInvoice bill={bill} paymentDetails={paymentDetails} variant="pdf" />),
    );
    const element = host.firstElementChild as HTMLElement;
    await document.fonts?.ready;

    const options = {
      pixelRatio: 2,
      backgroundColor: "#ffffff",
      width: A4_WIDTH_PX,
      height: element.scrollHeight,
    };
    // Safari paints some content only on the second pass.
    if (isSafari()) await toCanvas(element, options);
    const canvas = await toCanvas(element, options);

    // Where a page may break: under each table row and each block.
    const scale = canvas.width / element.offsetWidth;
    const top = element.getBoundingClientRect().top;
    const breaks = Array.from(element.querySelectorAll("tr, section, header, footer"))
      .map((node) => Math.round((node.getBoundingClientRect().bottom - top) * scale))
      .sort((a, b) => a - b);

    const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
    const contentW = PAGE_W_MM - MARGIN_MM * 2;
    const contentH = PAGE_H_MM - MARGIN_MM * 2;
    const pxPerMm = canvas.width / contentW;
    const pageHeightPx = Math.floor(contentH * pxPerMm);

    for (let y = 0, page = 0; y < canvas.height; page++) {
      let end = Math.min(y + pageHeightPx, canvas.height);
      if (end < canvas.height) {
        const candidates = breaks.filter((b) => b > y + pageHeightPx * 0.3 && b <= end);
        const last = candidates.at(-1);
        if (last !== undefined) end = last;
      }
      const sliceHeight = end - y;
      const slice = document.createElement("canvas");
      slice.width = canvas.width;
      slice.height = sliceHeight;
      const context = slice.getContext("2d");
      if (!context) throw new Error("Canvas is not available.");
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, slice.width, slice.height);
      context.drawImage(canvas, 0, y, canvas.width, sliceHeight, 0, 0, canvas.width, sliceHeight);

      if (page > 0) pdf.addPage();
      pdf.addImage(
        slice.toDataURL("image/jpeg", 0.92),
        "JPEG",
        MARGIN_MM,
        MARGIN_MM,
        contentW,
        sliceHeight / pxPerMm,
      );
      y = end;
    }

    pdf.setProperties({
      title: `Invoice ${bill.invoiceNumber}`,
      subject: `Invoice for ${bill.customer.name || "customer"}`,
      author: bill.seller.name,
    });
    return new File([pdf.output("blob")], invoiceFileName(bill.invoiceNumber), {
      type: "application/pdf",
    });
  } finally {
    root.unmount();
    host.remove();
  }
}

export function downloadFile(file: File) {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = file.name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
