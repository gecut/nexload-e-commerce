import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

type ModuleMocker = {
  module: (specifier: string, factory: () => Record<string, unknown>) => void;
};

// "bun:test" is loaded through a variable so the web tsconfig needs no Bun types.
const bunTestSpecifier = "bun:test";
const { mock } = (await import(bunTestSpecifier)) as { mock: ModuleMocker };

// `server-only` throws outside a Server Component; the footer reads server modules.
mock.module("server-only", () => ({}));

const { FooterFallback } = await import("./footer.comp.server");

const markup = renderToStaticMarkup(<FooterFallback />);
const headings = [...markup.matchAll(/<h2 class="([^"]*)">([^<]*)<\/h2>/g)];

test("every footer column title is an h2 with the label type step", () => {
  assert.ok(headings.length >= 3);
  for (const [, className] of headings)
    assert.match(className ?? "", /\btype-label\b/);
});

test("no footer column title starts with a slash", () => {
  assert.ok(headings.length >= 3);
  for (const [, , text] of headings) assert.ok(!(text ?? "").startsWith("/"));
});

test("the footer is flat: no checker-grid pattern layer and no hairline above the legal row", () => {
  assert.doesNotMatch(markup, /linear-gradient/);
  assert.doesNotMatch(markup, /\bborder-t\b/);
});
