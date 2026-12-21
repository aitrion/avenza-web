import qrcode from "qrcode-generator";
import { useMemo } from "react";

import { cn } from "@/lib/utils";

interface QrCodeProps {
  /** The text to encode, e.g. a `upi://pay` link. */
  value: string;
  /** Rendered size in px. */
  size?: number;
  /** Accessible name, e.g. "UPI QR code for Sharma Store". */
  label: string;
  className?: string;
}

/**
 * A QR code drawn as SVG in the browser (qrcode-generator, no dependencies).
 * Rendered as React elements rather than injected markup. Error correction M,
 * with the standard 4-module quiet zone, so phone cameras read it reliably.
 */
export function QrCode({ value, size = 200, label, className }: QrCodeProps) {
  const { count, path } = useMemo(() => {
    const qr = qrcode(0, "M");
    qr.addData(value);
    qr.make();
    const modules = qr.getModuleCount();
    let d = "";
    for (let row = 0; row < modules; row++) {
      for (let col = 0; col < modules; col++) {
        if (qr.isDark(row, col)) d += `M${col + 4} ${row + 4}h1v1h-1z`;
      }
    }
    return { count: modules + 8, path: d };
  }, [value]);

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${count} ${count}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className={cn("rounded-lg bg-white", className)}
    >
      <rect width={count} height={count} fill="#fff" />
      <path d={path} fill="#0f172a" />
    </svg>
  );
}
