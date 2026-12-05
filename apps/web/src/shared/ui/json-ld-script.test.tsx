import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

type ModuleMocker = { module: (specifier: string, factory: () => Record<string, unknown>) => void };

// "bun:test" is loaded through a variable so the web tsconfig needs no Bun types.
const bunTestSpecifier = "bun:test";
const { mock } = await import(bunTestSpecifier) as { mock: ModuleMocker };

const warnings: Array<{ event: string }> = [];

mock.module("server-only", () => ({}));
mock.module("@/shared/lib/seo.server", () => ({
  seoLogger: { warn: (fields: { event: string }) => { warnings.push(fields); } },
}));

const { JsonLdScript } = await import("./json-ld-script");

test("the script carries the loaded JSON-LD for the awaited input", async () => {
  const element = await JsonLdScript({
    input: Promise.resolve({ slug: "felt-hat" }),
    load: ({ slug }) => Promise.resolve(`{"slug":"${slug}"}`),
  });

  assert.match(renderToStaticMarkup(element), /<script type="application\/ld\+json">\{"slug":"felt-hat"\}<\/script>/);
});

test("a failed load is logged and drops the script", async () => {
  warnings.length = 0;

  const element = await JsonLdScript({
    input: Promise.resolve({ slug: "felt-hat" }),
    load: () => Promise.reject(new Error("CMS unavailable")),
  });

  assert.equal(element, null);
  assert.deepEqual(warnings.map(({ event }) => event), ["web.seo.jsonld.failed"]);
});

test("an input that rejects reaches the framework and is not logged as a JSON-LD failure", async () => {
  warnings.length = 0;

  await assert.rejects(
    JsonLdScript({
      input: Promise.reject(new Error("params rejects when the prerender is complete")),
      load: () => Promise.resolve("{}"),
    }),
    /prerender is complete/,
  );
  assert.deepEqual(warnings, []);
});
