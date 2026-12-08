import type { MetadataRoute } from "next";

import assert from "node:assert/strict";
import test from "node:test";

type ModuleMocker = {
  module: (specifier: string, factory: () => Record<string, unknown>) => void;
};

// "bun:test" is loaded through a variable so the web tsconfig needs no Bun types.
const bunTestSpecifier = "bun:test";
const { mock } = (await import(bunTestSpecifier)) as { mock: ModuleMocker };

mock.module("server-only", () => ({}));
mock.module("next/font/google", () => ({ Vazirmatn: () => ({ variable: "" }) }));
mock.module("@/shared/lib/env.constants.server", () => ({
  webEnv: {
    apiInternalUrl: "https://api.kolahat.example/rpc",
    cmsUrl: "https://cms.kolahat.example",
    healthcheckToken: "",
    nodeEnv: "test",
    revalidationSecret: "s".repeat(32),
    siteUrl: "https://kolahat.example",
  },
}));
// The mocks keep every real export: bun module mocks are process-wide, so a partial mock would break other test files.
const realCatalog = await import("@/modules/catalog/server");
const realContent = await import("@/modules/content/server");

mock.module("@/modules/catalog/server", () => ({
  ...realCatalog,
  getCatalog: async () => ({ items: [], totalPages: 1 }),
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

test("generateSitemap includes the /custom-order entry", async () => {
  const entries: MetadataRoute.Sitemap = await generateSitemap();

  assert.equal(
    entries.some((entry) => entry.url === "https://kolahat.example/custom-order"),
    true,
  );
});
