import type { CollectionConfig, GlobalConfig } from "payload";

import assert from "node:assert/strict";
import test from "node:test";

import { Categories } from "../catalog/category.collection";
import { ProductCategories } from "../catalog/product-category.collection";
import { ProductMedia } from "../catalog/product-media.collection";
import { ProductTags } from "../catalog/product-tag.collection";
import { ProductVariants } from "../catalog/product-variant.collection";
import { Products } from "../catalog/product.collection";
import { Tags } from "../catalog/tag.collection";
import { ShippingMethods } from "../checkout/shipping-method.collection";
import { ArticleCategories } from "../content/article-category.collection";
import { Articles } from "../content/article.collection";
import { Faqs } from "../content/faq.collection";
import { Navigation } from "../content/navigation.global";
import { Pages } from "../content/page.collection";
import { StoreSettings } from "../content/store-settings.global";
import { Reviews } from "../reviews/review.collection";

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
  navigation: Navigation,
  storeSettings: StoreSettings,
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

test("articles keep the publication stamp in front of the revalidator", () => {
  assert.equal(Articles.hooks?.beforeChange?.length, 1,);
},);

test("articles no longer write outbox events", () => {
  assert.equal(Articles.hooks?.afterChange?.length, 1,);
},);
