import path from "node:path";

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
      { hostname: "cdn.nexload.ir", pathname: "/**", protocol: "https" },
    ],
  },
  output: "standalone",
  outputFileTracingRoot: path.resolve(process.cwd(), "../.."),
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;
