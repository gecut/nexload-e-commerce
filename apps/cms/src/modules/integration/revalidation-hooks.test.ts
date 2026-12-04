import type { CollectionConfig, GlobalConfig } from "payload";

import assert from "node:assert/strict";
import test, { mock } from "node:test";

import { Categories } from "../catalog/category.collection";
import { ProductCategories } from "../catalog/product-category.collection";
import { ProductMedia } from "../catalog/product-media.collection";
import { ProductTags } from "../catalog/product-tag.collection";
import { ProductVariants } from "../catalog/product-variant.collection";
import { Products } from "../catalog/product.collection";
import { Tags } from "../catalog/tag.collection";
import { ShippingMethods } from "../checkout/shipping-method.collection";
import { ArticleCategories } from "../content/article-category.collection";
import { articlePublicationHooks } from "../content/article-publication.hooks";
import { Articles } from "../content/article.collection";
import { Faqs } from "../content/faq.collection";
import { Navigation } from "../content/navigation.global";
import { Pages } from "../content/page.collection";
import { StoreSettingsGlobal } from "../content/store-settings.global";
import { Reviews } from "../reviews/review.collection";
import { CommercePolicyGlobal } from "../settings/commerce-policy.global";
import { revalidator } from "./revalidator";

const collections: Record<string, CollectionConfig> = {
  articleCategories: ArticleCategories,
  articles: Articles,
  categories: Categories,
  faqs: Faqs,
  pages: Pages,
  productCategories: ProductCategories,
  productMedia: ProductMedia,
  productTags: ProductTags,
  productVariants: ProductVariants,
  products: Products,
  reviews: Reviews,
  shippingMethods: ShippingMethods,
  tags: Tags,
};

const globals: Record<string, GlobalConfig> = {
  commercePolicy: CommercePolicyGlobal,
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

type Sent = { paths: unknown[]; tags: string[] };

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
  const req = { context: {}, payload: { config: { localization: false, }, }, };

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
  const req = { context: {}, payload: { config: { localization: false, }, }, };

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

test("a published product change sends the product tags", async (t,) => {
  stubWebReceiver();
  t.after(() => mock.restoreAll(),);
  const doc = { id: 7, slug: "hat", status: "published", };

  await changeCollection(Products, { doc, previousDoc: doc, },);

  assert.deepEqual(sent.map(({ tags, },) => tags,), [["catalog", "products", "product-id:7", "product:hat",],],);
},);

test("a draft product change sends nothing", async (t,) => {
  stubWebReceiver();
  t.after(() => mock.restoreAll(),);
  const doc = { id: 7, slug: "hat", status: "draft", };

  await changeCollection(Products, { doc, previousDoc: doc, },);

  assert.deepEqual(sent, [],);
},);

test("unpublishing a product sends the tags of the published copy", async (t,) => {
  stubWebReceiver();
  t.after(() => mock.restoreAll(),);

  await changeCollection(Products, {
    doc: { id: 7, slug: "hat", status: "draft", },
    previousDoc: { id: 7, slug: "hat", status: "published", },
  },);

  assert.deepEqual(sent.map(({ tags, },) => tags,), [["catalog", "products", "product-id:7", "product:hat",],],);
},);

test("an active variant change sends its product id tag", async (t,) => {
  stubWebReceiver();
  t.after(() => mock.restoreAll(),);
  const doc = { active: true, id: 3, product: 7, };

  await changeCollection(ProductVariants, { doc, previousDoc: doc, },);

  assert.deepEqual(sent.map(({ tags, },) => tags,), [["catalog", "products", "product-id:7",],],);
},);

test("an inactive variant change sends nothing", async (t,) => {
  stubWebReceiver();
  t.after(() => mock.restoreAll(),);
  const doc = { active: false, id: 3, product: 7, };

  await changeCollection(ProductVariants, { doc, previousDoc: doc, },);

  assert.deepEqual(sent, [],);
},);

test("a published article change sends the article tags", async (t,) => {
  stubWebReceiver();
  t.after(() => mock.restoreAll(),);
  const doc = { _status: "published", id: 1, slug: "care", };

  await changeCollection(Articles, { doc, previousDoc: doc, },);

  assert.deepEqual(sent.map(({ tags, },) => tags,), [["content", "articles", "article:care",],],);
},);

test("a draft article change sends nothing", async (t,) => {
  stubWebReceiver();
  t.after(() => mock.restoreAll(),);

  await changeCollection(Articles, { doc: { _status: "draft", id: 1, slug: "care", }, },);

  assert.deepEqual(sent, [],);
},);

test("a store settings change sends the store settings tags", async (t,) => {
  stubWebReceiver();
  t.after(() => mock.restoreAll(),);

  await changeGlobal(StoreSettingsGlobal, { siteName: "shop", },);

  assert.deepEqual(sent.map(({ tags, },) => tags,), [["catalog", "content", "store-settings",],],);
},);

test("a commerce policy change sends the commerce policy tags", async (t,) => {
  stubWebReceiver();
  t.after(() => mock.restoreAll(),);

  await changeGlobal(CommercePolicyGlobal, { returns: { windowDays: 14, }, },);

  assert.deepEqual(sent.map(({ tags, },) => tags,), [["content", "global:commerce-policy",],],);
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
