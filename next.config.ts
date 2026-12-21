import type { NextConfig } from "next";

import { parseServerEnv } from "./src/config/env";

const env = parseServerEnv(process.env);

/**
 * Baseline security headers. A full Content-Security-Policy (with nonces) is a
 * later task; frame-ancestors is set now to block clickjacking.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  // geolocation=(self): "Use my location" on the shop address forms (only on click).
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(self), payment=()",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  typedRoutes: true,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  /**
   * The browser only ever calls /api/v1 on this origin. Next.js forwards it to the
   * Go API, so the refresh-token cookie is first-party and no CORS preflight is
   * needed (docs/AUTH_DESIGN.md in avenza-backend). The destination is fixed at
   * build time: changing API_ORIGIN in production needs a rebuild.
   */
  async rewrites() {
    return [{ source: "/api/v1/:path*", destination: `${env.API_ORIGIN}/api/v1/:path*` }];
  },
};

export default nextConfig;
