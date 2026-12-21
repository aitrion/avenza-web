"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";

import { shopSettingsQueries } from "../queries";

/**
 * Loads the uploaded UPI QR through the API client (it needs the access token)
 * and shows it from an object URL, revoked when the image changes.
 */
export function usePaymentQrUrl(shopId: string, version: string, enabled: boolean) {
  const query = useQuery({ ...shopSettingsQueries.paymentQr(shopId, version), enabled });
  const blob = enabled ? query.data : undefined;
  const url = useMemo(
    () => (blob && typeof URL.createObjectURL === "function" ? URL.createObjectURL(blob) : null),
    [blob],
  );
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  return { url, isLoading: enabled && query.isPending, isError: enabled && query.isError };
}

export function PaymentQrImage({
  url,
  alt,
  size = 200,
}: {
  url: string;
  alt: string;
  size?: number;
}) {
  return (
    // An object URL from our own API: next/image can't optimise it.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={alt}
      width={size}
      height={size}
      className="rounded-lg bg-white object-contain"
      style={{ width: size, height: size }}
    />
  );
}
