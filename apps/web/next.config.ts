import type { NextConfig } from "next";

import path from "node:path";

const isProd = process.env.NODE_ENV === "production";

/**
 * The directives that need no list of hosts. There is no `script-src`: Next.js writes inline scripts into the prerendered
 * pages, so it would need a nonce, and with it every page would be rendered on each request.
 */
const contentPolicy = "base-uri 'self'; form-action 'self'; object-src 'none'";

const nextConfig: NextConfig = {
  ...(process.env.BUILD_REV ? { deploymentId: process.env.BUILD_REV } : {}),
  // Only produce standalone distribution and file tracing during production builds
  ...(isProd
    ? {
        output: "standalone",
        outputFileTracingRoot: path.resolve(process.cwd(), "../.."),
      }
    : {}),
  // Keep memory footprint low during development
  onDemandEntries: {
    maxInactiveAge: 15 * 1000,
    pagesBufferLength: 2,
  },
  turbopack: {
    root: path.resolve(process.cwd(), "../.."),
  },
  cacheComponents: true,
  // Production only: it stands on the page cache of `next start`.
  ...(isProd ? { cacheHandler: path.resolve(process.cwd(), "cache-handler.mjs") } : {}),
  // A link loads the shell that its route shares, and a stored page of its own URL replaces that shell after the first visit.
  partialPrefetching: true,
  // Limits of Next.js: `stale` under 300 keeps content out of the shell that a link loads, `expire` under 300 keeps it out
  // of every stored page. `revalidate` is also how long a change can stay unseen when its message was lost.
  cacheLife: {
    // Everything with a price or a stock state.
    catalog: { expire: 3_600, revalidate: 300, stale: 300 },
    // Texts, menus and settings.
    content: { expire: 86_400, revalidate: 3_600, stale: 300 },
    // What stands in for an answer that the CMS did not give. It never expires: a page that expired is rendered before it is
    // sent, and while the CMS is down that is an error page instead of the page that is there.
    fallback: { expire: 31_536_000, revalidate: 15, stale: 300 },
  },
  compress: false,
  images: {
    formats: ["image/webp"],
    qualities: [75],
  },
  experimental: {
    // Avoid multi-gigabyte disk cache accumulation in dev; use fast in-memory compilation
    turbopackFileSystemCacheForDev: false,
    // The `instant()` tests need it (scripts/rig). It stays off everywhere else, the container image included.
    exposeTestingApiInProductionBuild: process.env.WEB_TESTING_API === "1",
  },
  async headers() {
    const immutable = "public, max-age=31536000, immutable";
    const stable = "public, max-age=300, s-maxage=3600";

    // A later entry replaces a header of the same name, so the general ones stand first.
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentPolicy },
          { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=()" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
      // Every page but the preview, which the panel shows in a frame from an address that the storefront does not know.
      {
        source: "/((?!preview/).*)",
        headers: [
          { key: "Content-Security-Policy", value: `${contentPolicy}; frame-ancestors 'none'` },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
      { source: "/_assets/:path*", headers: [{ key: "Cache-Control", value: immutable }] },
      // The preview address carries a token: no cache keeps the page, no other site learns the address.
      {
        source: "/preview/:path*",
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
      ...[
        "/favicon.ico", "/icon.svg", "/apple-touch-icon.png", "/brand/:path*",
        "/icon-192.png", "/icon-192-maskable.png", "/icon-512.png",
        "/icon-512-maskable.png", "/manifest.webmanifest",
        "/gecut-typography.webp",
      ].map((source) => ({ source, headers: [{ key: "Cache-Control", value: stable }] })),
    ];
  },
  async redirects() {
    return [
      {
        source: "/product/:slug*",
        destination: "/shop/:slug*",
        permanent: true,
      },
      {
        source: "/products/:slug*",
        destination: "/shop/:slug*",
        permanent: true,
      },
      {
        source: "/products",
        destination: "/shop",
        permanent: true,
      },
      {
        source: "/blog/:slug*",
        destination: "/blogs/:slug*",
        permanent: true,
      },
      {
        source: "/blog",
        destination: "/blogs",
        permanent: true,
      },
      {
        source: "/articles/:slug*",
        destination: "/blogs/:slug*",
        permanent: true,
      },
      {
        source: "/articles",
        destination: "/blogs",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    const cmsUrl = process.env.CMS_URL || "http://localhost:3001";

    return [
      {
        source: "/media/:path*",
        destination: `${cmsUrl}/media/:path*`,
      },
    ];
  },
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;
