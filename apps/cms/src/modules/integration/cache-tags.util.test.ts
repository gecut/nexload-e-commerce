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
  productLinkTags,
  productMediaTags,
  reviewTags,
  saleBoundaryTags,
  salesScoreTags,
  smsSettingsTags,
  stockChangeTags,
  storeSettingsTags,
  tagCollectionTags,
  variantTags,
} from "./cache-tags.util";

const hat = { brand: 2, createdAt: "2026-01-01T00:00:00.000Z", id: 7, slug: "hat", status: "published", };
const hatItself = ["product-id:7", "product-card:7", "product:hat"];
const allLists = ["products", "product-prices", "product-stock"];

test("a change that no list can notice clears the page and the cards of the product", () => {
  assert.deepEqual(productDocumentTags(hat, hat,), hatItself,);
  assert.deepEqual(productDocumentTags(hat, { ...hat, brand: { id: 2, }, },), hatItself,);
},);

test("a renamed product clears both of its addresses and the lists", () => {
  assert.deepEqual(
    productDocumentTags({ ...hat, slug: "new", }, hat,),
    ["product-id:7", "product-card:7", "product:new", "product:hat", ...allLists],
  );
},);

for (const [change, doc, previousDoc] of [
  ["a new product", hat, undefined],
  ["a published product", hat, { ...hat, status: "draft", }],
  ["a withdrawn product", { ...hat, status: "draft", }, hat],
  ["a retired product", { ...hat, status: "retired", }, hat],
  ["another brand", { ...hat, brand: 3, }, hat],
  ["no brand any more", { ...hat, brand: null, }, hat],
  ["another date", { ...hat, createdAt: "2026-02-01T00:00:00.000Z", }, hat]
] as const) {
  test(`${change} clears the lists too`, () => {
    assert.deepEqual(productDocumentTags(doc, previousDoc,), [...hatItself, ...allLists],);
  },);
}

test("a product that no visitor saw or sees clears nothing", () => {
  const draft = { ...hat, status: "draft", };

  assert.deepEqual(productDocumentTags(draft, undefined,), [],);
  assert.deepEqual(productDocumentTags(draft, { ...draft, slug: "old", },), [],);
},);

const variant = {
  active: true,
  id: 3,
  price: 100,
  pricingTiers: [{ discountBasisPoints: 500, id: "a", minimumQuantity: 1, }],
  product: 7,
  saleFrom: null,
  salePrice: null,
  saleUntil: null,
  stockQuantity: 5,
};
const shownProduct = ["product-id:7", "product-card:7"];

test("a new and a deleted variant clear every list: there is nothing to compare with", () => {
  assert.deepEqual(variantTags(variant,), [...shownProduct, "product-prices", "product-stock", "products"],);
},);

test("a change of a variant that no list can notice clears its product only", () => {
  assert.deepEqual(variantTags(variant, variant,), shownProduct,);
  assert.deepEqual(variantTags({ ...variant, stockQuantity: 1, }, { ...variant, product: { id: 7, }, },), shownProduct,);
  // Payload gives the rows new ids, and an empty field is null or absent.
  assert.deepEqual(variantTags({
    ...variant,
    pricingTiers: [{ discountBasisPoints: 500, id: "b", minimumQuantity: 1, }],
    salePrice: undefined,
  }, variant,), shownProduct,);
},);

for (const [field, change] of Object.entries({
  price: { price: 90, },
  pricingTiers: { pricingTiers: [], },
  saleFrom: { saleFrom: "2026-01-01T00:00:00.000Z", },
  salePrice: { salePrice: 80, },
  saleUntil: { saleUntil: "2026-01-02T00:00:00.000Z", },
},)) {
  test(`a change of ${field} clears the lists by price`, () => {
    assert.deepEqual(variantTags({ ...variant, ...change, }, variant,), [...shownProduct, "product-prices"],);
  },);
}

test("a variant that sells out or comes back clears the lists of what is in stock", () => {
  const soldOut = { ...variant, stockQuantity: 0, };

  assert.deepEqual(variantTags(soldOut, variant,), [...shownProduct, "product-stock"],);
  assert.deepEqual(variantTags(variant, soldOut,), [...shownProduct, "product-stock"],);
},);

test("a variant that is switched on or off clears the lists by price and by stock", () => {
  const off = { ...variant, active: false, };

  assert.deepEqual(variantTags(off, variant,), [...shownProduct, "product-prices", "product-stock"],);
  assert.deepEqual(variantTags(variant, off,), [...shownProduct, "product-prices", "product-stock"],);
},);

test("a variant that stays off clears nothing", () => {
  const off = { ...variant, active: false, };

  assert.deepEqual(variantTags(off,), [],);
  assert.deepEqual(variantTags({ ...off, price: 90, }, off,), [],);
},);

test("a variant that moves clears both products and every list", () => {
  assert.deepEqual(
    variantTags({ ...variant, product: 8, }, variant,),
    ["product-id:8", "product-card:8", ...shownProduct, "product-prices", "product-stock", "products"],
  );
},);

test("a photo clears the product that shows it, and the one that showed it before", () => {
  assert.deepEqual(productMediaTags({ product: { id: 7, }, },), shownProduct,);
  assert.deepEqual(productMediaTags({ product: 8, }, { product: 7, },), ["product-id:8", "product-card:8", ...shownProduct],);
},);

test("a link to a category or a tag clears the page and the lists, and no card, which shows neither", () => {
  assert.deepEqual(productLinkTags({ product: 7, },), ["product-id:7", "products"],);
  assert.deepEqual(productLinkTags({ product: 8, }, { product: { id: 7, }, },), ["product-id:8", "product-id:7", "products"],);
},);

test("a sale of a variant clears its product, and the lists only when it sold out or came back", () => {
  assert.deepEqual(stockChangeTags({ before: 5, productId: 7, quantity: 4, },), ["product-id:7"],);
  assert.deepEqual(stockChangeTags({ before: 1, productId: 7, quantity: 0, },), [...shownProduct, "product-stock"],);
  assert.deepEqual(stockChangeTags({ before: 0, productId: 7, quantity: 1, },), [...shownProduct, "product-stock"],);
},);

test("a sale that starts or ends clears its products and the lists by price", () => {
  assert.deepEqual(saleBoundaryTags([7, 8],), ["product-prices", ...shownProduct, "product-id:8", "product-card:8"],);
},);

test("a sale of a large part of the shop clears the whole storefront with one tag", () => {
  const products = Array.from({ length: 101, }, (_, index,) => index + 1,);

  assert.equal(saleBoundaryTags(products.slice(1,),).length, 201,);
  assert.deepEqual(saleBoundaryTags(products,), ["storefront"],);
},);

test("new numbers of sales clear the lists of the best sellers", () => {
  assert.deepEqual(salesScoreTags(), ["product-sales"],);
},);

test("a review clears the reviews of its product and the rating on its page and its card", () => {
  assert.deepEqual(reviewTags({ product: 7, },), ["reviews:7", ...shownProduct],);
  assert.deepEqual(reviewTags({ product: { id: 7, }, },), ["reviews:7", ...shownProduct],);
},);

test("a page and an article clear their old and their new address", () => {
  assert.deepEqual(pageTags({ slug: "terms", },), ["page:terms"],);
  assert.deepEqual(pageTags({ slug: "terms", }, { slug: "rules", },), ["page:terms", "page:rules"],);
  assert.deepEqual(articleTags({ slug: "care", }, { slug: "care", },), ["articles", "article:care"],);
  assert.deepEqual(articleTags({ slug: "care", }, { slug: "wash", },), ["articles", "article:care", "article:wash"],);
},);

test("what stands on many pages has one tag", () => {
  assert.deepEqual(brandTags(), ["brands"],);
  assert.deepEqual(categoryTags(), ["categories"],);
  assert.deepEqual(tagCollectionTags(), ["tags"],);
  assert.deepEqual(articleCategoryTags(), ["article-categories"],);
  assert.deepEqual(faqTags(), ["faqs"],);
  assert.deepEqual(navigationTags(), ["navigation"],);
  assert.deepEqual(contactChannelsTags(), ["contact-channels"],);
  assert.deepEqual(storeSettingsTags(), ["store-settings"],);
  assert.deepEqual(smsSettingsTags(), ["sms-settings"],);
  assert.deepEqual(globalTags("home-page",), ["global:home-page"],);
},);
