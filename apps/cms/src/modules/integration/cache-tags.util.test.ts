import assert from "node:assert/strict";
import test from "node:test";

import {
  articleCategoryTags,
  articleTags,
  brandTags,
  categoryTags,
  contactChannelsTags,
  faqTags,
  globalTags,
  navigationTags,
  pageTags,
  productDocumentTags,
  productRelationTags,
  reviewTags,
  shippingMethodTags,
  smsSettingsTags,
  storeSettingsTags,
  tagCollectionTags,
} from "./cache-tags.util";

test("a renamed product invalidates the old and the new slug", () => {
  assert.deepEqual(
    productDocumentTags({ id: 7, slug: "new", status: "published", }, { id: 7, slug: "old", status: "published", },),
    ["catalog", "products", "product-id:7", "product:new", "product:old",],
  );
});

test("a product with an unchanged slug invalidates its slug once", () => {
  assert.deepEqual(
    productDocumentTags({ id: 7, slug: "same", }, { id: 7, slug: "same", },),
    ["catalog", "products", "product-id:7", "product:same",],
  );
});

test("a variant invalidates its product by id", () => {
  assert.deepEqual(productRelationTags({ id: 3, product: 7, },), ["catalog", "products", "product-id:7",],);
  assert.deepEqual(productRelationTags({ id: 3, product: { id: 7, }, },), ["catalog", "products", "product-id:7",],);
});

test("a product link invalidates its product by id", () => {
  assert.deepEqual(productRelationTags({ product: 7, },), ["catalog", "products", "product-id:7",],);
  assert.deepEqual(productRelationTags({ product: { id: 7, }, },), ["catalog", "products", "product-id:7",],);
});

test("a renamed category invalidates the old and the new slug", () => {
  assert.deepEqual(
    categoryTags({ slug: "hats", }, { slug: "caps", },),
    ["catalog", "categories", "category:hats", "category:caps",],
  );
});

test("a category with an unchanged slug invalidates its slug once", () => {
  assert.deepEqual(categoryTags({ slug: "hats", }, { slug: "hats", },), ["catalog", "categories", "category:hats",],);
});

test("a tag invalidates the catalog tag list", () => {
  assert.deepEqual(tagCollectionTags(), ["catalog", "tags",],);
});

test("a brand invalidates the catalog and the brand list", () => {
  assert.deepEqual(brandTags(), ["catalog", "brands",],);
});

test("a page invalidates content and its own slug", () => {
  assert.deepEqual(pageTags({ slug: "terms", },), ["content", "page:terms",],);
});

test("a renamed page invalidates the old and the new slug", () => {
  assert.deepEqual(pageTags({ slug: "terms", }, { slug: "rules", },), ["content", "page:terms", "page:rules",],);
});

test("an article invalidates content, the article list and its own slug", () => {
  assert.deepEqual(articleTags({ slug: "care", },), ["content", "articles", "article:care",],);
});

test("a renamed article invalidates the old and the new slug", () => {
  assert.deepEqual(
    articleTags({ slug: "care", }, { slug: "wash", },),
    ["content", "articles", "article:care", "article:wash",],
  );
});

test("an article category invalidates the article list", () => {
  assert.deepEqual(articleCategoryTags(), ["content", "articles",],);
});

test("a faq invalidates the faq list", () => {
  assert.deepEqual(faqTags(), ["content", "faqs",],);
});

test("navigation invalidates the navigation tag", () => {
  assert.deepEqual(navigationTags(), ["content", "navigation",],);
});

test("store settings invalidate catalog and content", () => {
  assert.deepEqual(storeSettingsTags(), ["catalog", "content", "store-settings",],);
});

test("the SMS settings invalidate the catalog, whose pages offer the back-in-stock request", () => {
  assert.deepEqual(smsSettingsTags(), ["catalog",],);
});

test("a review invalidates its product reviews and the product", () => {
  assert.deepEqual(reviewTags({ product: 7, },), ["reviews:7", "product-id:7", "products",],);
  assert.deepEqual(reviewTags({ product: { id: 7, }, },), ["reviews:7", "product-id:7", "products",],);
});

test("a shipping method invalidates the shipping method list", () => {
  assert.deepEqual(shippingMethodTags(), ["shipping-methods",],);
});

test("a global invalidates its own tag and content", () => {
  assert.deepEqual(globalTags("landing-page",), ["content", "global:landing-page",],);
});

test("contact channels invalidate content and the contact channels tag", () => {
  assert.deepEqual(contactChannelsTags(), ["content", "contact-channels",],);
});
