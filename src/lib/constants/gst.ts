/**
 * GST slabs a shop can pick as its default product rate. The API stores tax
 * rates in basis points (`…Bps`): 18% = 1800 bps.
 */
export const GST_RATE_PERCENTS = [0, 5, 12, 18, 28] as const;
export type GstRatePercent = (typeof GST_RATE_PERCENTS)[number];

export function percentToBps(percent: number): number {
  return Math.round(percent * 100);
}

export function bpsToPercent(bps: number): number {
  return bps / 100;
}

/** "18%" for 1800 bps; "12.5%" for an off-slab 1250. */
export function formatBps(bps: number): string {
  return `${bpsToPercent(bps).toLocaleString("en-IN", { maximumFractionDigits: 2 })}%`;
}
