import assert from "node:assert/strict";
import test from "node:test";

type ModuleMocker = { module: (specifier: string, factory: () => Record<string, unknown>) => void };

// "bun:test" is loaded through a variable so the web tsconfig needs no Bun types.
const bunTestSpecifier = "bun:test";
const { mock } = await import(bunTestSpecifier) as { mock: ModuleMocker };

const cacheLifeCalls: string[] = [];
const loggedEvents: Array<{ durationMs: number; event: string }> = [];

mock.module("server-only", () => ({}));
const realNextCache = await import("next/cache");

mock.module("next/cache", () => ({
  ...realNextCache,
  cacheLife: (profile: string) => { cacheLifeCalls.push(profile); },
  cacheTag: () => undefined,
}));
mock.module("@/shared/lib/logging", () => ({
  logWebError: (fields: { durationMs: number; event: string }) => { loggedEvents.push(fields); },
}));
mock.module("@/shared/lib/cms.server", () => ({
  cms: {
    operations: {
      content: {
        getSiteChrome: () => new Promise((_resolve, reject) => {
          setTimeout(() => reject(new Error("CMS unavailable")), 20);
        }),
      },
    },
  },
}));

// Bun module mocks are process-wide and another test mocks this module, so the real one loads under a distinct specifier.
const isolatedContentServer = "./content.server.ts?isolated";
const { getSiteChrome } = await import(isolatedContentServer) as typeof import("./content.server");

test("a CMS failure returns the fallback chrome under the short cache profile only and logs the measured duration once", async () => {
  const chrome = await getSiteChrome();

  assert.deepEqual(chrome.legalLinks, []);
  assert.deepEqual(chrome.trust, { enamad: null, samandehi: null });
  assert.equal(cacheLifeCalls.at(-1), "volatile");
  assert.equal(loggedEvents.length, 1);
  const [logged] = loggedEvents;
  assert.ok(logged);
  assert.equal(logged.event, "content.site_chrome.failed");
  assert.ok(logged.durationMs >= 15);
});
