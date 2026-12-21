import { CircleOff, PackageCheck, PackageX, TriangleAlert } from "lucide-react";

import { Avatar } from "@/components/data/avatar";
import { StatusBadge } from "@/components/data/status-badge";
import { formatBps } from "@/lib/constants/gst";
import { formatPaise } from "@/lib/format/money";
import { cn } from "@/lib/utils";

import { stockLevel, type Product, type Stock } from "../schemas";

/**
 * Product placeholder (no product images in V1): initials on a tile whose tone
 * follows the category, so a shelf of one category looks related.
 */
export function ProductThumb({
  product,
  size = "md",
  className,
}: {
  product: Pick<Product, "name" | "categoryName">;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  return (
    <Avatar
      name={product.name}
      toneKey={product.categoryName ?? product.name}
      shape="square"
      size={size}
      className={className}
    />
  );
}

/** "12 pcs in stock" / "Low: 3 pcs" / "Out of stock": icon, colour and words. */
export function StockBadge({ stock, unit }: { stock: Stock; unit: string }) {
  const level = stockLevel(stock);
  if (level === "out") {
    return (
      <StatusBadge tone="danger" icon={PackageX}>
        Out of stock
      </StatusBadge>
    );
  }
  if (level === "low") {
    return (
      <StatusBadge tone="warning" icon={TriangleAlert}>
        Low: {stock.available.toLocaleString("en-IN")} {unit}
      </StatusBadge>
    );
  }
  return (
    <StatusBadge tone="success" icon={PackageCheck}>
      {stock.available.toLocaleString("en-IN")} {unit} in stock
    </StatusBadge>
  );
}

export function ProductStatusBadge({ status }: { status: Product["status"] }) {
  return status === "active" ? (
    <StatusBadge tone="success">Active</StatusBadge>
  ) : (
    <StatusBadge tone="neutral" icon={CircleOff}>
      Inactive
    </StatusBadge>
  );
}

/** Selling price, with the MRP struck through when it is higher. */
export function PriceStack({
  product,
  className,
}: {
  product: Pick<Product, "sellingPricePaise" | "mrpPaise">;
  className?: string;
}) {
  const showMrp = product.mrpPaise !== null && product.mrpPaise > product.sellingPricePaise;
  return (
    <span className={cn("inline-flex flex-col", className)}>
      <span className="font-semibold text-foreground tabular-nums">
        {formatPaise(product.sellingPricePaise)}
      </span>
      {showMrp && product.mrpPaise !== null ? (
        <span className="text-xs text-muted-foreground tabular-nums">
          <span className="sr-only">MRP </span>
          <s>{formatPaise(product.mrpPaise)}</s>
        </span>
      ) : null}
    </span>
  );
}

/** "Brand · 10 tablets", or "" when neither is set. */
export function brandAndPack(product: Pick<Product, "brand" | "packSize">): string {
  return [product.brand, product.packSize].filter(Boolean).join(" · ");
}

export function gstLabel(product: Pick<Product, "taxRateBps">): string {
  return `GST ${formatBps(product.taxRateBps)}`;
}
