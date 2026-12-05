import assert from "node:assert/strict";
import test from "node:test";

import { legalPageDefaultTitles } from "@repo/schema/content/legal-pages";

import { contentHandlers } from "./content.operations";

type Globals = Partial<Record<"legal-pages" | "navigation" | "store-settings", unknown>>;

function richText(text: string,) {
  return { root: { children: [{ children: [{ text, type: "text", }], type: "paragraph", }], type: "root", }, };
}

const emptyRichText = richText("   ",);

type CategoryDoc = { active: boolean; id: number; slug: string; title: string };

type FindArgs = { collection: string; sort?: string; where?: { active?: { equals?: boolean } } };

// Serves the category docs as Payload would for the given query: the `active` filter and the `title` sort are applied only when asked for.
function findServing(categories: CategoryDoc[],) {
  return (args: FindArgs,) => {
    const filtered = args.where?.active?.equals === undefined
      ? categories
      : categories.filter((category,) => category.active === args.where?.active?.equals,);
    const docs = args.sort === "title"
      ? [...filtered,].sort((left, right,) => left.title.localeCompare(right.title, "fa",),)
      : filtered;

    return Promise.resolve({ docs, },);
  };
}

// A request whose payload serves the given globals and categories; an unlisted global reads as never saved.
function requestServing(globals: Globals, categories: CategoryDoc[] = [],) {
  return {
    payload: {
      find: findServing(categories,),
      findGlobal: ({ slug, }: { slug: keyof Globals },) => Promise.resolve(globals[slug] ?? {},),
    },
  };
}

class NotFound extends Error {}

const errors = { NOT_FOUND: () => new NotFound("NOT_FOUND",), };

type Handler<Name extends "getLegalPage" | "getSiteChrome"> = Parameters<(typeof contentHandlers)[Name]>[0];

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

test("the site chrome lists only active categories, sorted by title", async () => {
  const chrome = await siteChrome({}, [
    { active: true, id: 3, slug: "hats", title: "کلاه", },
    { active: false, id: 2, slug: "old", title: "آرشیو", },
    { active: true, id: 1, slug: "bags", title: "اکسسوری", },
  ],);

  assert.deepEqual(chrome.categories, [
    { id: 1, slug: "bags", title: "اکسسوری", },
    { id: 3, slug: "hats", title: "کلاه", },
  ],);
},);
