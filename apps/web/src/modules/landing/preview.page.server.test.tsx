import assert from "node:assert/strict";
import test from "node:test";

import { defaultHomePage } from "@repo/contracts/cms";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToReadableStream } from "react-dom/server";

import type { LandingPreview } from "@/modules/content/server";

type ModuleMocker = { module: (specifier: string, factory: () => Record<string, unknown>) => void };

// "bun:test" is loaded through a variable so the web tsconfig needs no Bun types.
const bunTestSpecifier = "bun:test";
const { mock } = await import(bunTestSpecifier) as { mock: ModuleMocker };

let answer: LandingPreview = { state: "unavailable" };
const tokens: string[] = [];

mock.module("server-only", () => ({}));
// Every real export stays: Bun module mocks are process-wide, so a partial mock would break other test files.
const realContent = await import("@/modules/content/server");

mock.module("@/modules/content/server", () => ({
  ...realContent,
  getLandingPreview: async (token: string) => {
    tokens.push(token);

    return answer;
  },
}));

const { homePreviewMetadata, HomePreviewPage } = await import("./preview.page.server");

const router = {
  back: () => {},
  bfcacheId: "0",
  forward: () => {},
  prefetch: () => {},
  push: () => {},
  refresh: () => {},
  replace: () => {},
};

async function render(searchParams: Record<string, string | string[]>): Promise<string> {
  const stream = await renderToReadableStream(
    <AppRouterContext.Provider value={router}>
      <HomePreviewPage searchParams={Promise.resolve(searchParams)} />
    </AppRouterContext.Provider>,
  );
  await stream.allReady;

  return new Response(stream).text();
}

test("a good token shows the draft in its own order", async () => {
  tokens.length = 0;
  answer = {
    landing: {
      brands: [],
      categories: [],
      contactChannels: [],
      faqs: [],
      featuredProducts: [],
      home: { ...defaultHomePage, sections: [{ key: "banner", variant: "overlay" }, { key: "about", variant: "story" }] },
      latestArticles: [],
      navigation: [],
      storeName: "فروشگاه",
    },
    state: "ready",
  };
  const html = await render({ token: "signed" });

  assert.deepEqual(tokens, ["signed"]);
  assert.ok(html.indexOf('id="banner"') > 0);
  assert.ok(html.indexOf('id="banner"') < html.indexOf('id="about"'));
});

test("a page without a token never asks the CMS and says what to do", async () => {
  tokens.length = 0;
  const html = await render({});

  assert.deepEqual(tokens, []);
  assert.match(html, /صفحه اصلی را دوباره باز کنید/);
});

for (const state of ["denied", "unavailable"] as const) {
  test(`${state}: a message on the hero ground instead of the default page`, async () => {
    answer = { state };
    const html = await render({ token: "signed" });

    assert.match(html, /data-landing-hero/);
    assert.doesNotMatch(html, /id="about"|id="banner"/);
  });
}

test("the preview stays out of search engines and tells no other site its address", () => {
  assert.deepEqual(homePreviewMetadata.robots, { follow: false, index: false });
  assert.equal(homePreviewMetadata.referrer, "no-referrer");
});
