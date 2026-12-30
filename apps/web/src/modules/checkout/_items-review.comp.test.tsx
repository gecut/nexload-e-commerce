import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { CheckoutItemsReview } from "./_items-review.comp";

const cart = { items: [] } as unknown as Parameters<typeof CheckoutItemsReview>[0]["cart"];

test("the cart can be edited only until the order is placed", () => {
  assert.match(renderToStaticMarkup(<CheckoutItemsReview cart={cart} isEditable />), /ویرایش سبد/);
  assert.doesNotMatch(renderToStaticMarkup(<CheckoutItemsReview cart={cart} isEditable={false} />), /ویرایش سبد/);
});

test("the heading keeps the height of the link when the link goes", () => {
  assert.match(renderToStaticMarkup(<CheckoutItemsReview cart={cart} isEditable={false} />), /<section[^>]*><div class="[^"]*\bmin-h-control-sm\b/);
});
