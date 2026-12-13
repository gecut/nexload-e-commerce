import assert from "node:assert/strict";
import test from "node:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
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

const router = {
  back: () => {},
  bfcacheId: "0",
  forward: () => {},
  prefetch: () => {},
  push: () => {},
  refresh: () => {},
  replace: () => {},
};

// The member-page links read the router, as they do inside the storefront layout.
const markup = renderToStaticMarkup(
  <AppRouterContext.Provider value={router}>
    <FooterFallback />
  </AppRouterContext.Provider>,
);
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

test("the footer ends with the studio credit: the Gecut wordmark on white and its green line", () => {
  assert.match(markup, /gecut-typography\.webp/);
  assert.match(markup, /alt="طراحی و توسعه: جیکات وب"/);
  assert.match(markup, /footer-credit-line/);
  assert.match(markup, /data-site-footer/);
});
