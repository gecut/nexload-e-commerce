import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

type ModuleMocker = { module: (specifier: string, factory: () => Record<string, unknown>) => void };

// "bun:test" is loaded through a variable so the web tsconfig needs no Bun types.
const bunTestSpecifier = "bun:test";
const { mock } = await import(bunTestSpecifier) as { mock: ModuleMocker };

mock.module("server-only", () => ({}));

const { JsonLdScript } = await import("./json-ld-script.comp.server");

test("the script carries the loaded JSON-LD for the awaited input", async () => {
  const element = await JsonLdScript({
    input: Promise.resolve({ slug: "felt-hat" }),
    load: ({ slug }) => Promise.resolve(`{"slug":"${slug}"}`),
  });

  assert.match(renderToStaticMarkup(element), /<script type="application\/ld\+json">\{"slug":"felt-hat"\}<\/script>/);
});

test("nothing to describe renders nothing", async () => {
  assert.equal(await JsonLdScript({ input: Promise.resolve({ slug: "gone" }), load: () => Promise.resolve(null) }), null);
});

test("a failed load fails the page, so a stored page is never replaced by one without its JSON-LD", async () => {
  await assert.rejects(
    JsonLdScript({ input: Promise.resolve({ slug: "felt-hat" }), load: () => Promise.reject(new Error("CMS unavailable")) }),
    /CMS unavailable/,
  );
});
