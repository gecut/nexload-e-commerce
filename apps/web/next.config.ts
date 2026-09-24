import path from "node:path";

import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

const nextConfig: NextConfig = {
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
  cacheLife: {
    catalog: { expire: 3_600, revalidate: 300, stale: 60 },
    content: { expire: 86_400, revalidate: 3_600, stale: 300 },
    immutable: { expire: 31_536_000, revalidate: 2_592_000, stale: 86_400 },
    volatile: { expire: 60, revalidate: 15, stale: 5 },
  },
  compress: false,
  images: {
    formats: ["image/webp"],
    qualities: [75],
    remotePatterns: [
      { hostname: "localhost", pathname: "/**", protocol: "http" },
      { hostname: "127.0.0.1", pathname: "/**", protocol: "http" },
      { hostname: "cdn.nexload.ir", pathname: "/**", protocol: "https" },
    ],
  },
  experimental: {
    // Avoid multi-gigabyte disk cache accumulation in dev; use fast in-memory compilation
    turbopackFileSystemCacheForDev: false,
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
