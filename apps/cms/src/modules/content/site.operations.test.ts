import assert from "node:assert/strict";
import test from "node:test";

import { legalPageDefaultTitles } from "@repo/schema/content/legal-pages";

import { createStubDatabase } from "../../../test/dashboard-fixtures";
import { contentHandlers } from "./site.operations";

type Globals = Partial<Record<"contact-channels" | "legal-pages" | "navigation" | "store-settings", unknown>>;

function richText(text: string,) {
  return { root: { children: [{ children: [{ text, type: "text", }], type: "paragraph", }], type: "root", }, };
}

const emptyRichText = richText("   ",);

type CategoryDoc = { active: boolean; id: number; image?: unknown; parent?: number; slug: string; sortOrder?: number; title: string };

type FindArgs = { collection: string; sort?: string | string[]; where?: { active?: { equals?: boolean } } };

// Serves the category docs as Payload would for the given query: the `active` filter and the `sortOrder`, `title` sort are applied only when asked for.
function findServing(categories: CategoryDoc[],) {
  return (args: FindArgs,) => {
    const filtered = args.where?.active?.equals === undefined
      ? categories
      : categories.filter((category,) => category.active === args.where?.active?.equals,);
    const docs = Array.isArray(args.sort,) && args.sort.join() === "sortOrder,title"
      ? [...filtered,].sort((left, right,) =>
        (left.sortOrder ?? 0) - (right.sortOrder ?? 0) || left.title.localeCompare(right.title, "fa",),)
      : filtered;

    return Promise.resolve({ docs, },);
  };
}

// A request whose payload serves the given globals and categories; an unlisted global reads as never saved.
function requestServing(globals: Globals, categories: CategoryDoc[] = [],) {
  return {
    url: "https://cms.test/api/x",
    payload: {
      db: createStubDatabase(),
      find: findServing(categories,),
      findGlobal: ({ slug, }: { slug: keyof Globals },) => Promise.resolve(globals[slug] ?? {},),
    },
  };
}

class NotFound extends Error {}

const errors = { NOT_FOUND: () => new NotFound("NOT_FOUND",), };

type Handler<Name extends "getLanding" | "getLegalPage" | "getSiteChrome"> = Parameters<(typeof contentHandlers)[Name]>[0];

function legalPage(key: "privacy" | "returns" | "terms", globals: Globals,) {
  return contentHandlers.getLegalPage({
    errors,
    input: { key, },
    req: requestServing(globals,),
  } as unknown as Handler<"getLegalPage">,);
}

function siteChrome(globals: Globals, categories: CategoryDoc[] = [],) {
  return contentHandlers.getSiteChrome({
    req: requestServing(globals, categories,),
  } as unknown as Handler<"getSiteChrome">,);
}

test("a legal page with empty rich text is not found", async () => {
  await assert.rejects(
    legalPage("terms", { "legal-pages": { terms: { content: emptyRichText, title: "قوانین", }, }, },),
    NotFound,
  );
},);

test("a legal page that was never saved is not found", async () => {
  await assert.rejects(legalPage("privacy", {},), NotFound,);
},);

test("a filled legal page returns its title and content", async () => {
  const content = richText("متن قوانین",);
  const page = await legalPage("terms", {
    "legal-pages": { terms: { content, title: "قوانین ما", updatedOn: "2026-12-01T00:00:00.000Z", }, },
  },);

  assert.equal(page.key, "terms",);
  assert.equal(page.title, "قوانین ما",);
  assert.deepEqual(page.content, content,);
  assert.equal(page.updatedOn, "2026-12-01T00:00:00.000Z",);
},);

test("the site chrome links only the legal pages that have content", async () => {
  const chrome = await siteChrome({
    "legal-pages": {
      privacy: { content: emptyRichText, },
      returns: { content: richText("رویه",), title: "بازگرداندن", },
      terms: { content: richText("متن",), },
    },
  },);

  assert.deepEqual(chrome.legalLinks, [
    { key: "terms", title: legalPageDefaultTitles.terms, },
    { key: "returns", title: "بازگرداندن", },
  ],);
},);

test("a trust badge with both its id and its code is returned", async () => {
  const chrome = await siteChrome({
    "store-settings": { trust: { enamadCode: "code1", enamadId: "id1", }, },
  },);

  assert.deepEqual(chrome.trust.enamad, { code: "code1", id: "id1", },);
  assert.equal(chrome.trust.samandehi, null,);
},);

test("a trust badge with only its id is not returned", async () => {
  const chrome = await siteChrome({
    "store-settings": { trust: { samandehiId: "id2", }, },
  },);

  assert.equal(chrome.trust.samandehi, null,);
},);

test("a trust badge with only its code is not returned", async () => {
  const chrome = await siteChrome({
    "store-settings": { trust: { enamadCode: "code1", }, },
  },);

  assert.equal(chrome.trust.enamad, null,);
},);

test("the site chrome of never saved globals has no links, no menu and no badges", async () => {
  const chrome = await siteChrome({},);

  assert.deepEqual(chrome.legalLinks, [],);
  assert.deepEqual(chrome.navigation, [],);
  assert.deepEqual(chrome.categories, [],);
  assert.deepEqual(chrome.trust, { enamad: null, samandehi: null, },);
},);

test("the site chrome lists only active categories, sorted by order then title, with their parent", async () => {
  const chrome = await siteChrome({}, [
    { active: true, id: 3, parent: 1, slug: "hats", sortOrder: 0, title: "کلاه", },
    { active: false, id: 2, slug: "old", sortOrder: 0, title: "آرشیو", },
    { active: true, id: 1, slug: "bags", sortOrder: 0, title: "اکسسوری", },
  ],);

  assert.deepEqual(chrome.categories, [
    { id: 1, image: null, parentId: null, slug: "bags", title: "اکسسوری", },
    { id: 3, image: null, parentId: 1, slug: "hats", title: "کلاه", },
  ],);
},);

test("getSiteChrome returns category images", async () => {
  const chrome = await siteChrome({}, [
    {
      active: true,
      id: 3,
      image: { alt: "کلاه", filename: "hat.webp", height: 10, id: 9, width: 20, },
      slug: "hats",
      title: "کلاه",
    },
  ],);

  assert.ok(chrome.categories[0]?.image?.url,);
},);

type RecordedFind = Record<string, unknown>;

// A request whose payload records every find call and answers with the given docs.
function requestRecording(docs: unknown[],) {
  const calls: RecordedFind[] = [];
  const req = {
    payload: {
      find: (args: RecordedFind,) => {
        calls.push(args,);

        return Promise.resolve({ docs, page: 1, totalDocs: docs.length, totalPages: docs.length > 0 ? 1 : 0, },);
      },
    },
  };

  return { calls, req, };
}

type ListHandler<Name extends "listArticleCategories" | "listArticles"> = Parameters<(typeof contentHandlers)[Name]>[0];

test("the article categories are the active ones, read with public access and sorted by title", async () => {
  const { calls, req, } = requestRecording([
    { active: true, description: "درباره کلاه", id: 1, slug: "hats", title: "کلاه", },
    { active: true, description: null, id: 2, slug: "care", title: "نگهداری", },
  ],);
  const categories = await contentHandlers.listArticleCategories({
    input: {},
    req,
  } as unknown as ListHandler<"listArticleCategories">,);

  assert.deepEqual(categories, [
    { description: "درباره کلاه", id: 1, slug: "hats", title: "کلاه", },
    { description: null, id: 2, slug: "care", title: "نگهداری", },
  ],);
  assert.equal(calls.length, 1,);
  assert.deepEqual(
    { collection: calls[0]?.collection, depth: calls[0]?.depth, overrideAccess: calls[0]?.overrideAccess, pagination: calls[0]?.pagination, sort: calls[0]?.sort, where: calls[0]?.where, },
    { collection: "article-categories", depth: 0, overrideAccess: false, pagination: false, sort: "title", where: { active: { equals: true, }, }, },
  );
},);

function listArticles(input: { categorySlug?: string; page: number; pageSize: number; query?: string },) {
  const recording = requestRecording([],);

  return contentHandlers.listArticles({
    input,
    req: recording.req,
  } as unknown as ListHandler<"listArticles">,).then(() => recording.calls,);
}

test("a search query filters the articles by title", async () => {
  const [call,] = await listArticles({ page: 1, pageSize: 13, query: "نمد", },);

  assert.ok(call,);
  assert.equal(call.collection, "articles",);
  assert.equal(call.overrideAccess, false,);
  assert.deepEqual(call.where, {
    and: [
      { _status: { equals: "published", }, },
      { "category.active": { equals: true, }, },
      { title: { contains: "نمد", }, },
    ],
  },);
},);

test("no search query adds no title filter", async () => {
  const calls = await listArticles({ categorySlug: "hats", page: 1, pageSize: 13, },);

  assert.deepEqual(calls[0]?.where, {
    and: [
      { _status: { equals: "published", }, },
      { "category.slug": { equals: "hats", }, },
      { "category.active": { equals: true, }, },
    ],
  },);
},);

test("the product page copy is split into trimmed non-empty lines", async () => {
  const chrome = await siteChrome({
    "store-settings": {
      productPage: { careGuide: null, purchaseNotes: " ارسال به سراسر کشور \n\n۷ روز بازگشت\r\n", },
    },
  },);

  assert.deepEqual(chrome.productPage, { careGuide: [], purchaseNotes: ["ارسال به سراسر کشور", "۷ روز بازگشت",], },);
},);

const channelRows = [
  { handle: "sampleshop", kind: "instagram", placements: ["footer", "banner",], },
  { handle: "abc", kind: "phone", placements: ["footer",], },
  { handle: "+989123456789", kind: "phone", placements: ["contact-page",], },
  { handle: "a@b.co", kind: "email", placements: [], },
];

const expectedChannels = [
  {
    handle: "sampleshop",
    href: "https://instagram.com/sampleshop",
    kind: "instagram",
    label: "اینستاگرام",
    placements: ["footer", "banner",],
  },
  {
    handle: "+989123456789",
    href: "tel:+989123456789",
    kind: "phone",
    label: "تلفن",
    placements: ["contact-page",],
  },
  { handle: "a@b.co", href: "mailto:a@b.co", kind: "email", label: "ایمیل", placements: [], },
];

test("the site chrome carries the contact channels in global order and no support phone or email", async () => {
  const chrome = await siteChrome({ "contact-channels": { channels: channelRows, }, },);

  assert.deepEqual(chrome.contactChannels, expectedChannels,);
  assert.equal("supportPhone" in chrome, false,);
  assert.equal("supportEmail" in chrome, false,);
},);

test("the site chrome has no contact channels when none are saved", async () => {
  assert.deepEqual((await siteChrome({},)).contactChannels, [],);
},);

test("the site chrome carries the banner text, null when empty", async () => {
  assert.equal((await siteChrome({ "contact-channels": { bannerText: "ارسال رایگان", channels: [], }, },)).bannerText, "ارسال رایگان",);
  assert.equal((await siteChrome({},)).bannerText, null,);
},);

test("the landing carries the contact channels and no support phone or email", async () => {
  const landing = await contentHandlers.getLanding({
    input: {},
    req: requestServing({ "contact-channels": { channels: channelRows, }, },),
  } as unknown as Handler<"getLanding">,);

  assert.deepEqual(landing.contactChannels, expectedChannels,);
  assert.equal("supportPhone" in landing, false,);
  assert.equal("supportEmail" in landing, false,);
},);
