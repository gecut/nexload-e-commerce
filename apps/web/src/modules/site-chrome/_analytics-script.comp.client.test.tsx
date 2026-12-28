import assert from "node:assert/strict";
import test from "node:test";

import { PathnameContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

type ModuleMocker = { module: (specifier: string, factory: () => Record<string, unknown>) => void };

// "bun:test" is loaded through a variable so the web tsconfig needs no Bun types.
const bunTestSpecifier = "bun:test";
const { mock } = (await import(bunTestSpecifier)) as { mock: ModuleMocker };

// `next/script` adds its tag in an effect, so on the server it draws nothing in both states. The stand-in shows it.
mock.module("next/script", () => ({
  default: ({ onError: _onError, onReady: _onReady, strategy, ...attributes }: Record<string, unknown>) => (
    <script {...attributes} data-strategy={String(strategy)} />
  ),
}));

const { AnalyticsScript } = await import("./_analytics-script.comp.client");

const settings = {
  scriptUrl: "https://stats.example/script.js",
  websiteId: "8c4b1c1e-5d0f-4d53-9f0e-0a4a3b1c2d3e",
};

const render = (pathname: string, value: null | typeof settings) =>
  renderToStaticMarkup(
    <PathnameContext.Provider value={pathname}>
      <AnalyticsScript settings={value} />
    </PathnameContext.Provider>,
  );

test("with statistics off there is no script", () => {
  assert.equal(render("/", null), "");
});

test("with statistics on the script counts for the website, through the cleaning hook", () => {
  const html = render("/shop/cap", settings);

  assert.match(html, /src="https:\/\/stats\.example\/script\.js"/);
  assert.match(html, /data-website-id="8c4b1c1e-5d0f-4d53-9f0e-0a4a3b1c2d3e"/);
  assert.match(html, /data-before-send="cleanShopStatistics"/);
  assert.match(html, /data-do-not-track="true"/);
  assert.match(html, /data-strategy="afterInteractive"/);
});

test("the preview of the panel has no script", () => {
  assert.equal(render("/preview/home", settings), "");
});
