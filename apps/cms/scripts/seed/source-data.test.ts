import assert from "node:assert/strict";
import test from "node:test";

import { match } from "ts-pattern";

import { seedCategoryKeys, seedCategoryTree } from "./category-tree";
import {
  isSeedAssetUpload,
  loadSourceData,
  seedAssetFilename,
  sourceAssetPaths,
  type SourceBlogBlock,
} from "./source-data";

// A letter of the Arabic script (Persian letters included); digits and punctuation do not count.
const persianLetter = /(?=\p{Script=Arabic})\p{L}/u;

function blockText(block: SourceBlogBlock): string {
  return match(block)
    .with({ type: "paragraph" }, { type: "heading" }, { type: "callout" }, { type: "quote" }, ({ text }) => text)
    .with({ type: "checklist" }, ({ items }) => items.join(" "))
    .with({ type: "image" }, ({ caption }) => caption ?? "")
    .exhaustive();
}

// The seed copy is Persian; an article without a Persian letter is foreign or defaced text (C10).
test("every seed article has Persian text in its body and its excerpt", async () => {
  const { posts } = await loadSourceData();

  const offenders = posts
    .filter((post) => !persianLetter.test(post.excerpt) || !persianLetter.test(post.blocks.map(blockText).join(" ")))
    .map((post) => post.id);

  assert.deepEqual(offenders, []);
});

// A product must be publishable, and publishing needs at least one category (product publish invariant).
test("every seed product is filed under at least one category", async () => {
  const { products } = await loadSourceData();

  assert.ok(products.length > 0);
  assert.deepEqual(products.filter((product) => seedCategoryKeys(product).length === 0).map((product) => product.slug), []);
});

test("a seed asset name keeps no trailing -N for Payload to rewrite", () => {
  assert.equal(seedAssetFilename("/images/products/klt-50574-1.webp"), "seed-products-klt-50574_1.webp");
  assert.equal(seedAssetFilename("/images/blog/cover.jpg"), "seed-blog-cover.jpg");
});

test("a seed upload matches its asset after a WebP conversion or a duplicate counter", () => {
  assert.equal(isSeedAssetUpload("seed-products-klt-50574_1.webp", "seed-products-klt-50574_1.jpg"), true);
  assert.equal(isSeedAssetUpload("seed-products-klt-50574_1-3.webp", "seed-products-klt-50574_1.jpg"), true);
  assert.equal(isSeedAssetUpload("seed-products-klt-50574_2.webp", "seed-products-klt-50574_1.jpg"), false);
  assert.equal(isSeedAssetUpload("seed-products-klt-50574_10.webp", "seed-products-klt-50574_1.jpg"), false);
});

test("no two seed assets can match the same upload", async () => {
  const { posts, products } = await loadSourceData();
  const names = [...sourceAssetPaths(products, posts).keys()].map(seedAssetFilename);
  const clashes = names.flatMap((name) => names
    .filter((other) => other !== name && isSeedAssetUpload(other.replace(/\.[^.]+$/u, "-2.webp"), name))
    .map((other) => `${name} ~ ${other}`));

  assert.deepEqual(clashes, []);
});

test("the seed copy holds no HTML entity, and every article teaser is a whole sentence", async () => {
  const { posts, products } = await loadSourceData();

  assert.deepEqual(JSON.stringify({ posts, products, }).match(/&(?:#\d+|#x[\da-f]+|[a-z]+);/giu), null);
  assert.deepEqual(posts.filter(({ excerpt }) => !/[.؟!]$/u.test(excerpt)).map(({ slug }) => slug), []);
});

test("a product has a clean title and a description that says more than the title", async () => {
  const { products } = await loadSourceData();

  assert.deepEqual(products.filter(({ title }) => /\s{2}|\d/u.test(title)).map(({ title }) => title), []);
  assert.deepEqual(products.filter(({ description, title }) => description.join(" ").includes(title)).map(({ slug }) => slug), []);
  assert.deepEqual(products.filter(({ description, shortDescription }) => /\d/u.test(description.join(" ") + shortDescription)).map(({ slug }) => slug), []);
});

test("every category holds products and shows the photo of one of them, a different one each", async () => {
  const { products } = await loadSourceData();
  const photos = seedCategoryTree.map(({ key, photoOf }) => {
    const product = products.find(({ slug }) => slug === photoOf);

    assert.ok(product && seedCategoryKeys(product).includes(key), `${key} shows a photo of a product that is not in it`);

    return product.gallery[0]?.src;
  });

  assert.equal(new Set(photos).size, seedCategoryTree.length);
});
