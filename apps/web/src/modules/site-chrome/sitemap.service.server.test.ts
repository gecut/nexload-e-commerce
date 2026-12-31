import type { MetadataRoute } from "next";

import assert from "node:assert/strict";
import test from "node:test";

type ModuleMocker = {
  module: (specifier: string, factory: () => Record<string, unknown>) => void;
};

// "bun:test" is loaded through a variable so the web tsconfig needs no Bun types.
const bunTestSpecifier = "bun:test";
let cmsFailure: Error | null = null;
const { mock } = (await import(bunTestSpecifier)) as { mock: ModuleMocker };

mock.module("server-only", () => ({}));
const realNextServer = await import("next/server");
mock.module("next/server", () => ({ ...realNextServer, connection: () => Promise.resolve() }));
mock.module("next/font/google", () => ({ Vazirmatn: () => ({ variable: "" }) }));
mock.module("@/shared/lib/env.constants.server", () => ({
  webEnv: {
    apiInternalUrl: "https://api.shop.example/rpc",
    cmsUrl: "https://cms.shop.example",
    healthcheckToken: "",
    nodeEnv: "test",
    revalidationSecret: "s".repeat(32),
    siteUrl: "https://shop.example",
  },
}));
// The mocks keep every real export: bun module mocks are process-wide, so a partial mock would break other test files.
const realCatalog = await import("@/modules/catalog/server");
const realContent = await import("@/modules/content/server");

mock.module("@/modules/catalog/server", () => ({
  ...realCatalog,
  getCatalog: async () => {
    if (cmsFailure) throw cmsFailure;

    return { items: [], totalPages: 1 };
  },
  getCatalogFacets: async () => ({
    categories: [],
    priceRange: { maximumPrice: 0, minimumPrice: 0 },
    tags: [],
  }),
}));
mock.module("@/modules/content/server", () => ({
  ...realContent,
  getArticles: async () => ({ items: [], totalPages: 1 }),
}));

const { generateSitemap } = await import("./sitemap.service.server");

test("generateSitemap includes the /cooperation entry", async () => {
  const entries: MetadataRoute.Sitemap = await generateSitemap();

  assert.equal(
    entries.some((entry) => entry.url === "https://shop.example/cooperation"),
    true,
  );
});

test("a CMS that does not answer is an error, never a sitemap without products", async () => {
  cmsFailure = new Error("CMS unavailable");
  try {
    await assert.rejects(generateSitemap(), { cause: cmsFailure, message: "Sitemap sources failed: products" });
  } finally {
    cmsFailure = null;
  }
});
