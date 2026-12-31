import type { CollectionConfig, GlobalConfig } from "payload";

import assert from "node:assert/strict";
import test, { mock } from "node:test";

import {
  Brands,
  Categories,
  ProductCategories,
  ProductMedia,
  Products,
  ProductTags,
  ProductVariants,
  Tags,
} from "@/modules/catalog";
import { ShippingMethods } from "@/modules/checkout";
import {
  ArticleCategories,
  articlePublicationHooks,
  Articles,
  Faqs,
  Navigation,
  Pages,
  StoreSettingsGlobal,
} from "@/modules/content";
import { Reviews } from "@/modules/reviews";
import { CommercePolicyGlobal } from "@/modules/settings";

import { revalidator } from "./revalidation.adapter";

const collections: Record<string, CollectionConfig> = {
  articleCategories: ArticleCategories,
  articles: Articles,
  brands: Brands,
  categories: Categories,
  faqs: Faqs,
  pages: Pages,
  productCategories: ProductCategories,
  productMedia: ProductMedia,
  productTags: ProductTags,
  productVariants: ProductVariants,
  products: Products,
  reviews: Reviews,
  tags: Tags,
};

const globals: Record<string, GlobalConfig> = {
  navigation: Navigation,
  storeSettings: StoreSettingsGlobal,
};

for (const [name, config] of Object.entries(collections,)) {
  test(`${name} sends cache tags after a change`, () => {
    assert.ok((config.hooks?.afterChange?.length ?? 0) >= 1,);
  },);

  test(`${name} sends cache tags after a delete`, () => {
    assert.ok((config.hooks?.afterDelete?.length ?? 0) >= 1,);
  },);
}

for (const [name, config] of Object.entries(globals,)) {
  test(`${name} sends cache tags after a change`, () => {
    assert.ok((config.hooks?.afterChange?.length ?? 0) >= 1,);
  },);
}

// The revalidator logs every sent batch at info level; keep the test output quiet.
process.env.LOG_LEVEL ??= "error";

type Sent = { expire?: string[]; paths: unknown[]; tags: string[] };

const sent: Sent[] = [];

function stubWebReceiver(): void {
  sent.length = 0;
  mock.method(globalThis, "fetch", (_url: unknown, init?: RequestInit,) => {
    sent.push(JSON.parse(String(init?.body,),) as Sent,);

    return Promise.resolve(new Response(null, { status: 200, },),);
  },);
}

async function changeCollection(
  config: CollectionConfig,
  input: { doc: Record<string, unknown>; previousDoc?: Record<string, unknown> },
): Promise<void> {
  // `create` absorbs the search outbox write the catalog hooks add in the same transaction.
  const req = { context: {}, payload: { config: { localization: false, }, create: () => Promise.resolve({}), }, };

  for (const hook of config.hooks?.afterChange ?? []) {
    await hook({
      collection: { slug: config.slug, },
      context: {},
      data: input.doc,
      doc: input.doc,
      operation: "update",
      previousDoc: input.previousDoc ?? {},
      req,
    } as unknown as Parameters<typeof hook>[0],);
  }
  await revalidator.flush();
}

async function changeGlobal(config: GlobalConfig, doc: Record<string, unknown>,): Promise<void> {
  // `create` absorbs the search outbox write the catalog hooks add in the same transaction.
  const req = { context: {}, payload: { config: { localization: false, }, create: () => Promise.resolve({}), }, };

  for (const hook of config.hooks?.afterChange ?? []) {
    await hook({
      context: {},
      data: doc,
      doc,
      global: { slug: config.slug, },
      previousDoc: {},
      req,
    } as unknown as Parameters<typeof hook>[0],);
  }
  await revalidator.flush();
}

const hat = { id: 7, slug: "hat", status: "published", };
const allLists = ["products", "product-prices", "product-stock"];
const strap = { active: true, id: 3, price: 100, product: 7, stockQuantity: 5, };
const care = { _status: "published", id: 1, slug: "care", };

for (const [change, config, input, tags] of [
  ["a published product", Products, { doc: { ...hat, title: "new", }, previousDoc: hat, }, ["product-id:7", "product-card:7", "product:hat"]],
  [
    "the withdrawal of a product",
    Products,
    { doc: { ...hat, status: "draft", }, previousDoc: hat, },
    ["product-id:7", "product-card:7", "product:hat", ...allLists]
  ],
  ["a new price", ProductVariants, { doc: { ...strap, price: 90, }, previousDoc: strap, }, ["product-id:7", "product-card:7", "product-prices"]],
  [
    "a variant that is switched off",
    ProductVariants,
    { doc: { ...strap, active: false, }, previousDoc: strap, },
    ["product-id:7", "product-card:7", "product-prices", "product-stock"]
  ],
  ["a photo", ProductMedia, { doc: { id: 1, product: 7, }, }, ["product-id:7", "product-card:7"]],
  ["a category link", ProductCategories, { doc: { id: 1, product: 7, }, }, ["product-id:7", "products"]],
  ["a tag link", ProductTags, { doc: { id: 1, product: 7, }, }, ["product-id:7", "products"]],
  ["an approved review", Reviews, { doc: { id: 1, product: 7, status: "approved", }, }, ["reviews:7", "product-id:7", "product-card:7"]],
  ["a published article", Articles, { doc: care, previousDoc: care, }, ["articles", "article:care"]]
] as const) {
  test(`${change} sends the tags of what shows it`, async (t,) => {
    stubWebReceiver();
    t.after(() => mock.restoreAll(),);
    // The hooks that write to the database have tests of their own.
    const hooks = config === Reviews ? { ...config.hooks, afterChange: config.hooks?.afterChange?.slice(1,), } : config.hooks;

    await changeCollection({ ...config, hooks, }, input,);

    assert.deepEqual(sent.map((message,) => message.tags,), [tags],);
  },);
}

for (const [change, config, input] of [
  ["a draft product", Products, { doc: { ...hat, status: "draft", }, previousDoc: { ...hat, status: "draft", }, }],
  ["an inactive variant", ProductVariants, { doc: { ...strap, active: false, }, previousDoc: { ...strap, active: false, }, }],
  ["a draft article", Articles, { doc: { ...care, _status: "draft", }, }]
] as const) {
  test(`${change} sends nothing`, async (t,) => {
    stubWebReceiver();
    t.after(() => mock.restoreAll(),);

    await changeCollection(config, input,);

    assert.deepEqual(sent, [],);
  },);
}

for (const [change, input, expired] of [
  ["the withdrawal of a product", { doc: { ...hat, status: "draft", }, previousDoc: hat, }, ["product-id:7", "product:hat"]],
  ["a new address of a product", { doc: { ...hat, slug: "cap", }, previousDoc: hat, }, ["product-id:7", "product-card:7", "product:hat"]],
  ["a new name of a product", { doc: { ...hat, title: "new", }, previousDoc: hat, }, undefined]
] as const) {
  test(`${change} expires ${expired ? "its page at once" : "nothing"}`, async (t,) => {
    stubWebReceiver();
    t.after(() => mock.restoreAll(),);

    await changeCollection(Products, input,);

    assert.deepEqual(sent.map(({ expire, },) => expire?.toSorted(),), [expired?.toSorted()],);
  },);
}

test("a store settings change sends one tag", async (t,) => {
  stubWebReceiver();
  t.after(() => mock.restoreAll(),);

  await changeGlobal(StoreSettingsGlobal, { siteName: "shop", },);

  assert.deepEqual(sent.map(({ tags, },) => tags,), [["store-settings"],],);
},);

test("shipping methods and the commerce policy tell the storefront nothing: it caches neither", () => {
  assert.deepEqual([ShippingMethods.hooks, CommercePolicyGlobal.hooks], [undefined, undefined],);
},);

test("articles keep the publication stamp hook", () => {
  assert.deepEqual(Articles.hooks?.beforeChange, articlePublicationHooks.beforeChange,);
},);

test("product variants keep the pricing validator", () => {
  assert.equal(ProductVariants.hooks?.beforeChange?.length, 1,);
},);

test("products keep the publish invariant", () => {
  assert.equal(Products.hooks?.beforeChange?.length, 1,);
},);

test("categories keep the cycle guard", () => {
  assert.equal(Categories.hooks?.beforeChange?.length, 1,);
},);

test("product media keeps the primary synchronizer", () => {
  assert.equal(ProductMedia.hooks?.beforeChange?.length, 1,);
},);
