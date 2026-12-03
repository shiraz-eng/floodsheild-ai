import type { NextConfig } from "next";

// Security headers (docs/SECURITY_ARCHITECTURE.md, docs/security/). The CSP is built from what the app actually loads: a single
// tile origin (ADR-0021 superseded by ADR-0035), no third-party scripts, fonts self-hosted by next/font, no browser-side calls to Supabase (all auth/data goes
// through the server). Next's inline bootstrap scripts need 'unsafe-inline' unless a per-request nonce is used; nonces force dynamic
// rendering and conflict with Cache Components, so that is a documented residual hardening item (SEC-FE-01). Dev needs 'unsafe-eval'.
const isProd = process.env.NODE_ENV === "production";
// Map tiles are the only third-party origin the browser contacts (a privacy trust boundary: the provider sees the visitor IP).
// The origin comes from the same variable as the tile layer, so changing provider cannot silently desynchronize the CSP.
const tileOrigin = (() => {
  try {
    return new URL((process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png").replace("{s}", "a")).origin;
  } catch {
    return "https://tile.openstreetmap.org";
  }
})();
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isProd ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'", // Leaflet and React set inline styles
  `img-src 'self' data: blob: ${tileOrigin}`,
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isProd ? ["upgrade-insecure-requests"] : []),
].join("; ");
const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  ...(isProd ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] : []), // ignored over plain HTTP; no includeSubDomains/preload until the domain plan is final
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // The Phase 4 prototype lived under /prototype; keep old links working.
  async redirects() {
    return [
      { source: "/prototype", destination: "/", permanent: false },
      { source: "/prototype/:path*", destination: "/:path*", permanent: false },
    ];
  },
};

export default nextConfig;
