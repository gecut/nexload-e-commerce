import assert from "node:assert/strict";
import test from "node:test";

import { renderToReadableStream } from "react-dom/server";

type ModuleMocker = { module: (specifier: string, factory: () => Record<string, unknown>) => void };

// "bun:test" is loaded through a variable so the web tsconfig needs no Bun types.
const bunTestSpecifier = "bun:test";
const { mock } = await import(bunTestSpecifier) as { mock: ModuleMocker };

let cmsPage: unknown = null;
let cmsFailure: unknown = null;
const warned: Array<{ event: string }> = [];

mock.module("server-only", () => ({}));
const realNextServer = await import("next/server");
const realLogging = await import("@/shared/lib/logging.service.server");

mock.module("next/server", () => ({ ...realNextServer, connection: () => Promise.resolve() }));
// Bun module mocks are process-wide: stub every export so later test files still resolve their imports.
mock.module("./cms-reads.service.server", () => ({
  getArticle: async () => null,
  getArticleCategories: async () => [],
  getArticles: async () => ({ items: [], totalPages: 0 }),
  getLandingData: async () => null,
  getLandingPreview: async () => null,
  getLegalPage: async () => null,
  getSiteChrome: async () => null,
  getContentPage: () => (cmsFailure ? Promise.reject(cmsFailure) : Promise.resolve(cmsPage)),
}));
mock.module("@/shared/lib/logging.service.server", () => ({
  ...realLogging,
  logWebWarn: (fields: { event: string }) => { warned.push(fields); },
}));

const { AboutPage } = await import("./about.page.server");

async function render(): Promise<string> {
  const stream = await renderToReadableStream(<AboutPage />);
  await stream.allReady;

  return new Response(stream).text();
}

test("a CMS outage keeps the static about page, drops the CMS section and logs a warning once", async () => {
  cmsFailure = new Error("CMS unavailable");
  warned.length = 0;
  const html = await render();

  assert.match(html, /اطلاعات قابل اتکا/);
  assert.doesNotMatch(html, /عنوان سی‌ام‌اس/);
  assert.deepEqual(warned.map(({ event }) => event), ["content.about_section.failed"]);
});

test("an existing CMS page renders after the static part", async () => {
  cmsFailure = null;
  cmsPage = { content: null, title: "عنوان سی‌ام‌اس" };
  warned.length = 0;
  const html = await render();

  assert.match(html, /اطلاعات قابل اتکا/);
  assert.match(html, /عنوان سی‌ام‌اس/);
  assert.deepEqual(warned, []);
});

test("a missing CMS page renders the static part only, without a warning", async () => {
  cmsFailure = null;
  cmsPage = null;
  warned.length = 0;
  const html = await render();

  assert.match(html, /اطلاعات قابل اتکا/);
  assert.doesNotMatch(html, /عنوان سی‌ام‌اس/);
  assert.deepEqual(warned, []);
});
