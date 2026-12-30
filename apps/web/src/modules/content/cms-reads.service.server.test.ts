import assert from "node:assert/strict";
import test from "node:test";

type ModuleMocker = { module: (specifier: string, factory: () => Record<string, unknown>) => void };

// "bun:test" is loaded through a variable so the web tsconfig needs no Bun types.
const bunTestSpecifier = "bun:test";
const { mock } = await import(bunTestSpecifier) as { mock: ModuleMocker };

const cacheLifeCalls: string[] = [];
let pageFailure: unknown = null;
const defaultLandingFailure = new Error("CMS unavailable");
const landingInputs: unknown[] = [];
let readLanding = (): Promise<unknown> => Promise.reject(defaultLandingFailure);
let readChrome = (): Promise<unknown> => new Promise((_resolve, reject) => {
  setTimeout(() => reject(new Error("CMS unavailable")), 20);
});
const loggedEvents: Array<{ durationMs: number; event: string }> = [];
const cacheTagCalls: string[][] = [];
const listArticlesInputs: unknown[] = [];
const listArticleCategoriesInputs: unknown[] = [];

mock.module("server-only", () => ({}));
const realNextCache = await import("next/cache");

mock.module("next/cache", () => ({
  ...realNextCache,
  cacheLife: (profile: string) => { cacheLifeCalls.push(profile); },
  cacheTag: (...tags: string[]) => { cacheTagCalls.push(tags); },
}));
const realNextServer = await import("next/server");

mock.module("next/server", () => ({ ...realNextServer, connection: () => Promise.resolve() }));
const realLogging = await import("@/shared/lib/logging.service.server");

mock.module("@/shared/lib/logging.service.server", () => ({
  ...realLogging,
  logWebError: (fields: { durationMs: number; event: string }) => { loggedEvents.push(fields); },
}));
mock.module("@/shared/lib/cms.adapter.server", () => ({
  cms: {
    operations: {
      content: {
        getLanding: (input: unknown) => {
          landingInputs.push(input);

          return readLanding();
        },
        getPage: () => Promise.reject(pageFailure),
        getSiteChrome: () => readChrome(),
        listArticleCategories: (input: unknown) => {
          listArticleCategoriesInputs.push(input);

          return Promise.resolve([{ description: null, id: 1, slug: "hats", title: "کلاه" }]);
        },
        listArticles: (input: unknown) => {
          listArticlesInputs.push(input);

          return Promise.resolve({ items: [], page: 1, pageSize: 13, totalItems: 0, totalPages: 0 });
        },
      },
    },
  },
}));

// Bun module mocks are process-wide and another test mocks this module, so the real one loads under a distinct specifier.
const isolatedContentServer = "./cms-reads.service.server.ts?isolated";
const { getArticleCategories, getArticles, getContentPage, getLandingData, getLandingPreview, getSiteChrome, searchArticles } = await import(isolatedContentServer) as typeof import("./cms-reads.service.server");
const { CMSOperationError } = await import("@nexload-sdk/payload-operations/errors");

/** Runs `read` as `next build` does. */
async function duringBuild<T>(read: () => Promise<T>): Promise<T> {
  const phase = process.env.NEXT_PHASE;

  process.env.NEXT_PHASE = "phase-production-build";
  try {
    return await read();
  } finally {
    if (phase === undefined) delete process.env.NEXT_PHASE;
    else process.env.NEXT_PHASE = phase;
  }
}

test("a build without a CMS gets the neutral chrome under the short cache profile and logs the measured duration once", async () => {
  const chrome = await duringBuild(() => getSiteChrome());

  assert.deepEqual(chrome.legalLinks, []);
  assert.deepEqual(chrome.trust, { enamad: null, samandehi: null });
  assert.deepEqual(cacheLifeCalls, ["fallback"]);
  assert.equal(loggedEvents.length, 1);
  const [logged] = loggedEvents;
  assert.ok(logged);
  assert.equal(logged.event, "content.site_chrome.failed");
  assert.ok(logged.durationMs >= 15);
});

test("a build without a CMS gets the default landing under the short cache profile and logs once", async () => {
  cacheLifeCalls.length = 0;
  loggedEvents.length = 0;

  const landing = await duringBuild(() => getLandingData());

  assert.deepEqual(landing.featuredProducts, []);
  assert.deepEqual(landing.latestArticles, []);
  assert.deepEqual(landing.brands, []);
  assert.equal(landing.home.heroVariant, "full");
  assert.equal(landing.home.bannerImage, null);
  assert.deepEqual(
    landing.home.sections.map(({ key }) => key),
    ["about", "brands", "categories", "products", "banner", "articles", "faq"],
  );
  assert.deepEqual(cacheLifeCalls, ["fallback"]);
  assert.equal(loggedEvents.length, 1);
  assert.equal(loggedEvents[0]?.event, "content.landing.failed");
});

test("a running shop that has not seen the CMS yet fails, so no neutral page is stored over a good one", async () => {
  loggedEvents.length = 0;

  await assert.rejects(getSiteChrome(), /CMS unavailable/);
  await assert.rejects(getLandingData(), defaultLandingFailure);
  assert.equal(loggedEvents.length, 0);
});

test("a CMS that stops answering leaves the last answers in place, and is asked again soon", async () => {
  const landing = { featuredProducts: [{ id: 7 }], home: { sections: ["last"] } };
  const chrome = { storeName: "last" };

  readLanding = () => Promise.resolve(landing);
  readChrome = () => Promise.resolve(chrome);
  assert.deepEqual([await getLandingData(), await getSiteChrome()], [landing, chrome]);

  readLanding = () => Promise.reject(defaultLandingFailure);
  readChrome = () => Promise.reject(defaultLandingFailure);
  cacheLifeCalls.length = 0;
  assert.deepEqual([await getLandingData(), await getSiteChrome()], [landing, chrome]);
  assert.deepEqual(cacheLifeCalls, ["fallback", "fallback"]);
});

test("the cached landing is refreshed by a change of the home page, of a brand or of a product on it", async () => {
  readLanding = () => Promise.resolve({ featuredProducts: [{ id: 7 }], home: { sections: [] } });
  cacheTagCalls.length = 0;
  await getLandingData();

  assert.ok(cacheTagCalls.flat().includes("global:home-page"));
  assert.ok(cacheTagCalls.flat().includes("brands"));
  assert.ok(cacheTagCalls.flat().includes("product-card:7"));
});

test("the preview reads the draft with its token and stays out of every cache", async () => {
  const draft = { home: { sections: [] } };
  readLanding = () => Promise.resolve(draft);
  cacheLifeCalls.length = 0;
  cacheTagCalls.length = 0;
  landingInputs.length = 0;

  assert.deepEqual(await getLandingPreview("signed"), { landing: draft, state: "ready" });
  assert.deepEqual(landingInputs, [{ previewToken: "signed" }]);
  assert.deepEqual([...cacheLifeCalls, ...cacheTagCalls], []);
});

test("a refused preview token is an expected answer, so nothing is logged", async () => {
  loggedEvents.length = 0;
  readLanding = () => Promise.reject(
    new CMSOperationError({ code: "FORBIDDEN", defined: true, message: "Forbidden", status: 403 }),
  );

  assert.deepEqual(await getLandingPreview("old"), { state: "denied" });
  assert.equal(loggedEvents.length, 0);
});

test("a preview that the CMS cannot answer is unavailable, never the default page, and is logged once without the token", async () => {
  loggedEvents.length = 0;
  readLanding = () => Promise.reject(defaultLandingFailure);

  assert.deepEqual(await getLandingPreview("secret-token"), { state: "unavailable" });
  assert.equal(loggedEvents.length, 1);
  assert.equal(loggedEvents[0]?.event, "content.landing_preview.failed");
  assert.doesNotMatch(JSON.stringify(loggedEvents), /secret-token/);
});

test("a missing CMS page becomes null", async () => {
  pageFailure = new CMSOperationError({ code: "NOT_FOUND", defined: true, message: "Not found", status: 404 });

  assert.equal(await getContentPage("about"), null);
});

test("any other CMS page failure propagates so it is never cached as a missing page", async () => {
  const outage = new Error("CMS unavailable");
  pageFailure = outage;

  await assert.rejects(getContentPage("about"), outage);
});

test("a search reads the CMS without a cache; a list of articles is cached and carries its tags", async () => {
  listArticlesInputs.length = 0;
  cacheTagCalls.length = 0;
  await searchArticles({ category: "hats", page: 2, pageSize: 13, q: "نمد" });
  assert.deepEqual(cacheTagCalls, []);
  await getArticles({ pageSize: 13 });
  assert.deepEqual(cacheTagCalls, [["storefront", "articles", "article-categories"]]);

  assert.deepEqual(listArticlesInputs, [
    { categorySlug: "hats", page: 2, pageSize: 13, query: "نمد" },
    { page: 1, pageSize: 13 },
  ]);
});

test("the article categories are read from the CMS under the content cache and the articles tag", async () => {
  cacheLifeCalls.length = 0;
  cacheTagCalls.length = 0;
  const categories = await getArticleCategories();

  assert.deepEqual(categories, [{ description: null, id: 1, slug: "hats", title: "کلاه" }]);
  assert.deepEqual(listArticleCategoriesInputs, [{}]);
  assert.deepEqual(cacheLifeCalls, ["content"]);
  assert.deepEqual(cacheTagCalls, [["storefront", "articles", "article-categories"]]);
});
