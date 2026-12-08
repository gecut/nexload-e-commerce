import assert from "node:assert/strict";
import test from "node:test";

type ModuleMocker = { module: (specifier: string, factory: () => Record<string, unknown>) => void };

// "bun:test" is loaded through a variable so the web tsconfig needs no Bun types.
const bunTestSpecifier = "bun:test";
const { mock } = await import(bunTestSpecifier) as { mock: ModuleMocker };

const cacheLifeCalls: string[] = [];
const loggedEvents: string[] = [];

mock.module("server-only", () => ({}));
const realNextCache = await import("next/cache");

mock.module("next/cache", () => ({
  ...realNextCache,
  cacheLife: (profile: string) => { cacheLifeCalls.push(profile); },
  cacheTag: () => {},
}));
const realLogging = await import("@/shared/lib/logging.service.server");

mock.module("@/shared/lib/logging.service.server", () => ({
  ...realLogging,
  logWebError: (fields: { event: string }) => { loggedEvents.push(fields.event); },
}));
mock.module("@/shared/lib/cms.adapter.server", () => ({
  cms: {
    operations: {
      customOrders: { getCatalog: () => Promise.reject(new TypeError("fetch failed")) },
    },
  },
}));

// Bun module mocks are process-wide, so the real service loads under a distinct specifier.
const isolatedService = "./catalog.service.server.ts?isolated";
const { loadCustomOrderCatalog } = await import(isolatedService) as typeof import("./catalog.service.server");

test("an unreachable CMS yields no catalog under the short cache profile and one log, so the build does not fail", async () => {
  assert.equal(await loadCustomOrderCatalog(), null);
  assert.deepEqual(cacheLifeCalls, ["catalog", "volatile"]);
  assert.deepEqual(loggedEvents, ["custom-order.catalog.failed"]);
});
